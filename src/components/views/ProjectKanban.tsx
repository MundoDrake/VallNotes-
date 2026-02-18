import { useMemo, useState, memo } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects,
  DropAnimation,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { AlertCircle } from 'lucide-react';
import type { Workspace, FolderConfig, VallNotesView } from '../../types';
import { useProjectFiles, useMoveNoteStatus } from '../../hooks/useProjectFiles';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';
import { applyFilters, sortNotes } from '../../services/filtering';

interface ProjectKanbanProps {
  workspace: Workspace;
  folderPath: string;
  folderRelativePath: string;
  folderConfig: FolderConfig;
  onSelectNote: (relativePath: string) => void;
  view?: VallNotesView;
  filters?: {
    modules?: string[];
    cycles?: string[];
  };
}

interface NoteItem {
  id: string;
  title: string;
  relativePath: string;
  status: string | null;
  priority: string | null;
  dueDate: string | null;
}

export const ProjectKanban = memo(function ProjectKanban({
  workspace,
  folderPath: _folderPath,
  folderRelativePath,
  folderConfig,
  onSelectNote,
  view,
  filters,
}: ProjectKanbanProps) {
  const { data: files = [], isLoading, error } = useProjectFiles(workspace.id, folderRelativePath);
  const moveNoteStatus = useMoveNoteStatus();
  
  const [activeId, setActiveId] = useState<string | null>(null);

  // Determina qual propriedade usar para agrupar (groupBy da view ou 'status' padrão)
  const groupByField = view?.groupBy || 'status';
  
  // Extrai colunas da propriedade de agrupamento
  const columns = useMemo(() => {
    const groupProp = folderConfig.properties.find(p => p.id === groupByField);
    if (!groupProp?.options) return [];
    
    return [
      { id: `no_${groupByField}`, label: `Sem ${groupProp.name}`, color: 'gray' },
      ...groupProp.options.map(opt => ({
        id: opt.value,
        label: opt.label,
        color: opt.color || 'gray',
      })),
    ];
  }, [folderConfig, groupByField]);

  // Organiza notas por coluna baseado no groupBy
  const notesByColumn = useMemo(() => {
    const map: Record<string, NoteItem[]> = {};

    // Inicializa colunas vazias
    columns.forEach(col => {
      map[col.id] = [];
    });

    // Aplica filtros da view
    let filteredFiles = files;
    if (view?.filters) {
      const result = applyFilters(filteredFiles as unknown as any[], view.filters);
      filteredFiles = result as unknown as typeof filteredFiles;
    }

    // Aplica filtros de modules (da sidebar)
    if (filters?.modules && filters.modules.length > 0) {
      filteredFiles = filteredFiles.filter(file => {
        const fileModules = (file as any).modules || [];
        return filters.modules!.some(moduleId => fileModules.includes(moduleId));
      });
    }

    // Aplica ordenação da view
    if (view?.sortBy) {
      const result = sortNotes(filteredFiles as unknown as any[], view.sortBy, view.sortDirection);
      filteredFiles = result as unknown as typeof filteredFiles;
    }

    // Distribui notas
    filteredFiles.forEach(file => {
      const note: NoteItem = {
        id: file.id,
        title: file.title || file.name.replace('.json', ''),
        relativePath: file.id.replace(workspace.path, '').replace(/^[/\\]/, ''),
        status: file.status || null,
        priority: file.priority || null,
        dueDate: file.dueDate || null,
      };

      // Usa o valor da propriedade de agrupamento
      const groupValue = (file as any)[groupByField] || (file as any)[groupByField.replace('_', '')];
      const columnId = groupValue || `no_${groupByField}`;

      if (map[columnId]) {
        map[columnId].push(note);
      } else {
        map[`no_${groupByField}`].push(note);
      }
    });

    return map;
  }, [files, columns, workspace.path, groupByField, view?.filters, view?.sortBy, view?.sortDirection, filters?.modules]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Encontra a coluna de destino
    let targetColumnId = overId;
    
    // Se soltou sobre um card, encontra a coluna do card
    const isOverCard = files.some(f => f.id === overId);
    if (isOverCard) {
      const overFile = files.find(f => f.id === overId);
      targetColumnId = overFile?.status || 'no_status';
    }

    // Se a coluna não existe no config, não faz nada
    if (!columns.some(col => col.id === targetColumnId)) return;

    // Encontra a nota sendo arrastada
    const activeFile = files.find(f => f.id === activeId);
    if (!activeFile) return;

    const currentStatus = activeFile.status || 'no_status';
    
    // Só atualiza se mudou de coluna
    if (currentStatus !== targetColumnId) {
      const relativePath = activeFile.id.replace(workspace.path, '').replace(/^[/\\]/, '');
      
      await moveNoteStatus.mutateAsync({
        workspace,
        relativePath,
        newStatus: targetColumnId === 'no_status' ? '' : targetColumnId,
        parentPath: folderRelativePath,
      });
    }
  };

  const dropAnimation: DropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({
      styles: {
        active: {
          opacity: '0.5',
        },
      },
    }),
  };

  // Encontra nota ativa para o overlay
  const activeNote = useMemo(() => {
    if (!activeId) return null;
    const file = files.find(f => f.id === activeId);
    if (!file) return null;
    
    return {
      id: file.id,
      title: file.title || file.name.replace('.json', ''),
      relativePath: file.id.replace(workspace.path, '').replace(/^[/\\]/, ''),
      status: file.status || null,
      priority: file.priority || null,
      dueDate: file.dueDate || null,
    };
  }, [activeId, files, workspace.path]);

  // Encontra definição de prioridade para badges
  const priorityProp = folderConfig.properties.find(p => p.id === 'priority');

  // Tratamento de erro
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500">
        <AlertCircle size={48} className="mb-4" />
        <p className="text-lg font-medium">Erro ao carregar arquivos</p>
        <p className="text-sm text-gray-500 mt-2">{error instanceof Error ? error.message : 'Erro desconhecido'}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-x-auto overflow-y-hidden">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 h-full p-4 min-w-max">
          {columns.map(column => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              title={column.label}
              color={column.color}
              notes={notesByColumn[column.id] || []}
              priorityProp={priorityProp}
              onSelectNote={onSelectNote}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={dropAnimation}>
          {activeNote ? (
            <KanbanCard
              note={activeNote}
              priorityProp={priorityProp}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
});
