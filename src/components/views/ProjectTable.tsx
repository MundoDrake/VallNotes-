import { useState, useMemo, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, FileText, AlertCircle } from 'lucide-react';
import type { Workspace, PropertyDefinition, VallNotesView } from '../../types';
import { readFolderConfig } from '../../services/folderConfig';
import { useProjectFiles, useUpdateNoteProperty } from '../../hooks/useProjectFiles';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryClient';
import { PropertyBadge } from '../properties/PropertyBadge';

interface ProjectTableProps {
  workspace: Workspace;
  folderPath: string;
  folderRelativePath: string;
  onSelectNote: (relativePath: string) => void;
  view?: VallNotesView;
}

interface NoteRow {
  id: string;
  title: string;
  relativePath: string;
  status: string | null;
  priority: string | null;
  dueDate: string | null;
  updatedAt: string | null;
}

const columnHelper = createColumnHelper<NoteRow>();

export function ProjectTable({ workspace, folderPath, folderRelativePath, onSelectNote, view }: ProjectTableProps) {
  // Usa sorting da view se disponível
  const initialSorting = useMemo(() => {
    if (view?.sortBy) {
      return [{ id: view.sortBy, desc: view.sortDirection === 'desc' }];
    }
    return [];
  }, [view]);
  
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  
  // React Query hooks
  const { data: files = [], isLoading: isLoadingFiles, error: filesError } = useProjectFiles(
    workspace.id, 
    folderRelativePath
  );
  
  const { data: folderConfig, error: configError } = useQuery({
    queryKey: queryKeys.folderConfig(folderPath),
    queryFn: () => readFolderConfig(folderPath),
    staleTime: 60000, // 1 minuto - config não muda frequentemente
  });
  
  const updateProperty = useUpdateNoteProperty();

  // Transforma dados para o formato da tabela - MEMOIZADO para evitar re-renders
  const notes: NoteRow[] = useMemo(() => {
    if (!files || files.length === 0) return [];

    let filteredFiles = files;

    // Aplica filtros da view se existirem
    if (view?.filters) {
      filteredFiles = files.filter(file => {
        return Object.entries(view.filters!).every(([key, filterValue]) => {
          if (!filterValue) return true;
          const fileValue = (file as any)[key];
          return fileValue === filterValue;
        });
      });
    }

    return filteredFiles.map(file => ({
      id: file.id,
      title: file.title || file.name.replace('.json', ''),
      relativePath: file.id.replace(workspace.path, '').replace(/^[/\\]/, ''),
      status: file.status || null,
      priority: file.priority || null,
      dueDate: file.dueDate || null,
      updatedAt: file.updatedAt,
    }));
  }, [files, workspace.path, view?.filters]);

  // Handler para atualizar propriedade - MEMOIZADO
  const handlePropertyChange = useCallback(async (
    relativePath: string, 
    propertyId: string, 
    value: string | string[] | null
  ) => {
    try {
      await updateProperty.mutateAsync({
        workspace,
        relativePath,
        propertyId,
        value,
      });
    } catch (error) {
      console.error('[ProjectTable] Erro ao atualizar propriedade:', error);
    }
  }, [updateProperty, workspace]);

  // Helper para criar coluna de propriedade - MEMOIZADO
  const createPropertyColumn = useCallback((propDef: PropertyDefinition) => {
    if (propDef.id === 'status') {
      return columnHelper.accessor('status', {
        header: 'Status',
        cell: info => {
          const value = info.getValue();
          return (
            <PropertyBadge
              definition={propDef}
              value={value ? { propertyId: 'status', value } : undefined}
              onChange={(val) => handlePropertyChange(info.row.original.relativePath, 'status', val)}
            />
          );
        },
      });
    }
    
    if (propDef.id === 'priority') {
      return columnHelper.accessor('priority', {
        header: 'Prioridade',
        cell: info => {
          const value = info.getValue();
          return (
            <PropertyBadge
              definition={propDef}
              value={value ? { propertyId: 'priority', value } : undefined}
              onChange={(val) => handlePropertyChange(info.row.original.relativePath, 'priority', val)}
            />
          );
        },
      });
    }
    
    if (propDef.id === 'due_date') {
      return columnHelper.accessor('dueDate', {
        header: 'Data',
        cell: info => {
          const value = info.getValue();
          if (!value) return <span className="text-gray-300">-</span>;
          
          const date = new Date(value);
          return (
            <span className="text-xs text-gray-600">
              {date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
            </span>
          );
        },
      });
    }
    
    return null;
  }, [handlePropertyChange]);

  // Criação das colunas - MEMOIZADA para evitar recriação em cada render
  const columns = useMemo(() => {
    const cols = [
      columnHelper.accessor('title', {
        header: 'Título',
        cell: info => (
          <button
            onClick={() => onSelectNote(info.row.original.relativePath)}
            className="flex items-center gap-2 text-left hover:text-blue-600 transition-colors"
          >
            <FileText size={16} className="text-gray-400" />
            <span className="font-medium">{info.getValue()}</span>
          </button>
        ),
      }),
    ];

    // Adiciona colunas baseadas no folderConfig
    if (folderConfig) {
      folderConfig.properties.forEach(prop => {
        const column = createPropertyColumn(prop);
        if (column) cols.push(column);
      });
    }

    return cols;
  }, [folderConfig, createPropertyColumn, onSelectNote]);

  const table = useReactTable({
    data: notes,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // Tratamento de erro
  if (filesError) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500">
        <AlertCircle size={48} className="mb-4" />
        <p className="text-lg font-medium">Erro ao carregar arquivos</p>
        <p className="text-sm text-gray-500 mt-2">{filesError instanceof Error ? filesError.message : 'Erro desconhecido'}</p>
      </div>
    );
  }

  if (configError) {
    console.warn('[ProjectTable] Erro ao carregar config:', configError);
  }

  if (isLoadingFiles) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0">
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <th
                  key={header.id}
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={header.column.getToggleSortingHandler()}
                >
                  <div className="flex items-center gap-1">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getIsSorted() && (
                      <ArrowUpDown size={14} className="text-gray-400" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {table.getRowModel().rows.map(row => (
            <tr
              key={row.id}
              className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
            >
              {row.getVisibleCells().map(cell => (
                <td key={cell.id} className="px-4 py-3">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      
      {notes.length === 0 && (
        <div className="flex flex-col items-center justify-center h-64 text-gray-400">
          <p className="text-lg mb-2">Nenhuma nota encontrada</p>
          <p className="text-sm">Crie notas nesta pasta para visualizá-las aqui</p>
        </div>
      )}
    </div>
  );
}
