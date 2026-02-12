// ============================================
// TableView - Data Grid com TanStack Table + Virtualização
// ============================================

import { useMemo, useState, useRef } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type RowSelectionState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useItems, useUpdateItem } from "../../../hooks";
import type { Item, ItemStatus, ItemType } from "../../../types";
import { 
  ChevronDown, 
  ChevronUp, 
  Loader2,
  AlertCircle
} from "lucide-react";

interface TableViewProps {
  workspaceId: string;
  filters?: {
    itemTypes?: ItemType[];
    status?: ItemStatus;
    priority?: number;
  };
  onSelectItem?: (item: Item) => void;
}

// ============================================
// Column Definitions
// ============================================

const STATUS_OPTIONS = [
  { value: 'backlog', label: 'Backlog', color: 'bg-gray-100 text-gray-700' },
  { value: 'todo', label: 'To Do', color: 'bg-blue-100 text-blue-700' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'review', label: 'Review', color: 'bg-purple-100 text-purple-700' },
  { value: 'done', label: 'Done', color: 'bg-green-100 text-green-700' },
  { value: 'canceled', label: 'Canceled', color: 'bg-red-100 text-red-700' },
];

const PRIORITY_OPTIONS = [
  { value: 1, label: 'Lowest', color: 'text-gray-500' },
  { value: 2, label: 'Low', color: 'text-blue-600' },
  { value: 3, label: 'Medium', color: 'text-yellow-600' },
  { value: 4, label: 'High', color: 'text-orange-600' },
  { value: 5, label: 'Urgent', color: 'text-red-600' },
];

// ============================================
// Main Component
// ============================================

export function TableView({ workspaceId, filters, onSelectItem }: TableViewProps) {
  // Data fetching
  const { data: items = [], isLoading, error } = useItems({
    workspaceId,
    ...filters,
  });

  // Mutations
  const updateItem = useUpdateItem();

  // Local state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnId: string } | null>(null);

  // Ref for virtualization
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Extract dynamic columns from properties
  const dynamicColumns = useMemo(() => {
    const propertyKeys = new Set<string>();
    items.forEach(item => {
      if (item.properties && typeof item.properties === 'object') {
        Object.keys(item.properties).forEach(key => {
          if (!['status', 'priority', 'dueDate'].includes(key)) {
            propertyKeys.add(key);
          }
        });
      }
    });
    return Array.from(propertyKeys);
  }, [items]);

  // Column definitions
  const columns = useMemo<ColumnDef<Item>[]>(() => {
    const baseColumns: ColumnDef<Item>[] = [
      // Selection column
      {
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            checked={table.getIsAllPageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
        ),
        size: 40,
      },
      // Title column
      {
        accessorKey: 'title',
        header: 'Título',
        cell: ({ row, getValue }) => {
          const value = getValue<string | null>() || 'Sem título';
          return (
            <button
              onClick={() => onSelectItem?.(row.original)}
              className="text-left font-medium text-blue-600 hover:text-blue-800 hover:underline"
            >
              {value}
            </button>
          );
        },
        size: 300,
      },
      // Status column (editable)
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row, getValue, column }) => {
          const value = getValue<ItemStatus | null>();
          const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === column.id;
          
          if (isEditing) {
            return (
              <select
                autoFocus
                value={value || ''}
                onChange={(e) => {
                  const newStatus = e.target.value as ItemStatus || null;
                  updateItem.mutate({
                    itemId: row.original.id,
                    updates: { status: newStatus },
                  });
                  setEditingCell(null);
                }}
                onBlur={() => setEditingCell(null)}
                className="w-full text-sm border rounded px-2 py-1"
              >
                <option value="">Sem status</option>
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            );
          }

          const statusOption = STATUS_OPTIONS.find(opt => opt.value === value);
          return (
            <button
              onClick={() => setEditingCell({ rowId: row.id, columnId: column.id })}
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                statusOption?.color || 'bg-gray-100 text-gray-800'
              }`}
            >
              {statusOption?.label || 'Sem status'}
            </button>
          );
        },
        size: 140,
      },
      // Priority column (editable)
      {
        accessorKey: 'priority',
        header: 'Prioridade',
        cell: ({ row, getValue, column }) => {
          const value = getValue<number | null>();
          const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === column.id;
          
          if (isEditing) {
            return (
              <select
                autoFocus
                value={value || ''}
                onChange={(e) => {
                  const newPriority = e.target.value ? Number(e.target.value) : null;
                  updateItem.mutate({
                    itemId: row.original.id,
                    updates: { priority: newPriority },
                  });
                  setEditingCell(null);
                }}
                onBlur={() => setEditingCell(null)}
                className="w-full text-sm border rounded px-2 py-1"
              >
                <option value="">Sem prioridade</option>
                {PRIORITY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            );
          }

          const priorityOption = PRIORITY_OPTIONS.find(opt => opt.value === value);
          return (
            <button
              onClick={() => setEditingCell({ rowId: row.id, columnId: column.id })}
              className={`text-sm font-medium ${priorityOption?.color || 'text-gray-500'}`}
            >
              {priorityOption?.label || '—'}
            </button>
          );
        },
        size: 120,
      },
      // Due Date column (editable)
      {
        accessorKey: 'dueDate',
        header: 'Data de Entrega',
        cell: ({ row, getValue, column }) => {
          const value = getValue<number | null>();
          const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === column.id;
          
          if (isEditing) {
            return (
              <input
                autoFocus
                type="date"
                value={value ? new Date(value).toISOString().split('T')[0] : ''}
                onChange={(e) => {
                  const newDate = e.target.value ? new Date(e.target.value).getTime() : null;
                  updateItem.mutate({
                    itemId: row.original.id,
                    updates: { dueDate: newDate },
                  });
                  setEditingCell(null);
                }}
                onBlur={() => setEditingCell(null)}
                className="w-full text-sm border rounded px-2 py-1"
              />
            );
          }

          if (!value) return <span className="text-gray-400">—</span>;
          
          const date = new Date(value);
          const isOverdue = date < new Date();
          
          return (
            <button
              onClick={() => setEditingCell({ rowId: row.id, columnId: column.id })}
              className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-700'}`}
            >
              {date.toLocaleDateString('pt-BR')}
            </button>
          );
        },
        size: 140,
      },
    ];

    // Dynamic columns from properties
    const dynamicCols: ColumnDef<Item>[] = dynamicColumns.map(key => ({
      accessorFn: (row) => row.properties?.[key],
      id: key,
      header: key.charAt(0).toUpperCase() + key.slice(1),
      cell: ({ getValue }) => {
        const value = getValue();
        if (value === null || value === undefined) return <span className="text-gray-400">—</span>;
        if (Array.isArray(value)) return <span>{value.join(', ')}</span>;
        return <span>{String(value)}</span>;
      },
      size: 150,
    }));

    return [...baseColumns, ...dynamicCols];
  }, [dynamicColumns, editingCell, onSelectItem, updateItem]);

  // Create table
  const table = useReactTable({
    data: items,
    columns,
    state: {
      sorting,
      rowSelection,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // Virtualization
  const { rows } = table.getRowModel();
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 45, // Row height estimate
    overscan: 10,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();

  // Selected items count
  const selectedCount = Object.keys(rowSelection).length;

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500">Carregando items...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500">
        <AlertCircle className="w-12 h-12 mb-4" />
        <p className="text-lg font-medium">Erro ao carregar items</p>
        <p className="text-sm text-gray-500 mt-2">
          {error instanceof Error ? error.message : 'Erro desconhecido'}
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Tabela de Items
          </h2>
          {selectedCount > 0 && (
            <span className="text-sm text-blue-600 font-medium">
              {selectedCount} selecionado{selectedCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="text-sm text-gray-500">
          {items.length} items
        </div>
      </div>

      {/* Table container */}
      <div
        ref={tableContainerRef}
        className="flex-1 overflow-auto"
      >
        <table className="w-full border-collapse">
          {/* Header */}
          <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider
                             px-4 py-3 border-r border-gray-200 dark:border-gray-700 last:border-r-0"
                    style={{ width: header.getSize() }}
                  >
                    {header.isPlaceholder ? null : (
                      <button
                        className={`flex items-center gap-1 hover:text-gray-700 ${
                          header.column.getCanSort() ? 'cursor-pointer select-none' : ''
                        }`}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === 'asc' && (
                          <ChevronUp className="w-4 h-4" />
                        )}
                        {header.column.getIsSorted() === 'desc' && (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          {/* Virtualized body */}
          <tbody>
            <tr>
              <td colSpan={columns.length} style={{ height: `${virtualRows[0]?.start ?? 0}px` }} />
            </tr>
            {virtualRows.map(virtualRow => {
              const row = rows[virtualRow.index];
              return (
                <tr
                  key={row.id}
                  className={`border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50
                    ${row.getIsSelected() ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                  style={{ height: `${virtualRow.size}px` }}
                >
                  {row.getVisibleCells().map(cell => (
                    <td
                      key={cell.id}
                      className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100 border-r border-gray-100 dark:border-gray-800 last:border-r-0"
                      style={{ width: cell.column.getSize() }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <td colSpan={columns.length} style={{ height: `${totalSize - (virtualRows[virtualRows.length - 1]?.end ?? 0)}px` }} />
            </tr>
          </tbody>
        </table>

        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <p className="text-sm">Nenhum item encontrado</p>
          </div>
        )}
      </div>
    </div>
  );
}
