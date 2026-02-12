// ============================================
// BoardView - Kanban Board com useItems
// ============================================

import { useMemo, useState, useCallback } from 'react';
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
import { AlertCircle, Loader2, Plus } from 'lucide-react';
import { useItems, useUpdateItem, useCreateItem } from '../../../hooks';
import type { Item, ItemStatus, ItemId, ItemType } from '../../../types';
import { BoardColumn } from './BoardColumn';
import { BoardCard } from './BoardCard';

interface BoardViewProps {
  workspaceId: string;
  parentId?: ItemId | null;
  filters?: {
    itemTypes?: ItemType[];
    status?: ItemStatus;
    priority?: number;
  };
  onSelectItem?: (item: Item) => void;
  onCreateItem?: () => void;
}

// Status columns configuration
const STATUS_COLUMNS: { id: ItemStatus; label: string; color: string }[] = [
  { id: 'backlog', label: 'Backlog', color: 'gray' },
  { id: 'todo', label: 'To Do', color: 'blue' },
  { id: 'in_progress', label: 'In Progress', color: 'yellow' },
  { id: 'review', label: 'Review', color: 'purple' },
  { id: 'done', label: 'Done', color: 'green' },
  { id: 'canceled', label: 'Canceled', color: 'red' },
];

export function BoardView({ 
  workspaceId, 
  parentId = null,
  filters,
  onSelectItem,
  onCreateItem 
}: BoardViewProps) {
  // Data fetching
  const { data: items = [], isLoading, error } = useItems({
    workspaceId,
    parentId,
    itemTypes: filters?.itemTypes || ['task'] as ItemType[],
    status: filters?.status,
    priority: filters?.priority,
  });
  
  // Mutations
  const updateItem = useUpdateItem();
  const createItem = useCreateItem();
  
  // Local state
  const [activeId, setActiveId] = useState<ItemId | null>(null);

  // Group items by status (client-side)
  const itemsByColumn = useMemo(() => {
    const map: Record<ItemStatus, Item[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      review: [],
      done: [],
      canceled: [],
      archived: [],
    };

    items.forEach(item => {
      const status = item.status || 'backlog';
      if (map[status as ItemStatus]) {
        map[status as ItemStatus].push(item);
      } else {
        map.backlog.push(item);
      }
    });

    return map;
  }, [items]);

  // Sensors for drag & drop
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

  // Drag handlers
  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as ItemId);
  }, []);

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeId = active.id as ItemId;
    const overId = over.id as ItemId;

    // Find target column (status)
    let targetStatus: ItemStatus | null = null;
    
    // Check if dropped on a column
    const isOverColumn = STATUS_COLUMNS.some(col => col.id === overId);
    if (isOverColumn) {
      targetStatus = overId as ItemStatus;
    } else {
      // Dropped on a card - find its column
      const overItem = items.find(i => i.id === overId);
      if (overItem) {
        targetStatus = (overItem.status || 'backlog') as ItemStatus;
      }
    }

    if (!targetStatus) return;

    // Find dragged item
    const activeItem = items.find(i => i.id === activeId);
    if (!activeItem) return;

    const currentStatus = (activeItem.status || 'backlog') as ItemStatus;
    
    // Only update if status changed
    if (currentStatus !== targetStatus) {
      updateItem.mutate({
        itemId: activeId,
        updates: { status: targetStatus },
      });
    }
  }, [items, updateItem]);

  // Drop animation
  const dropAnimation: DropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({
      styles: {
        active: {
          opacity: '0.5',
        },
      },
    }),
  };

  // Active item for overlay
  const activeItem = useMemo(() => {
    if (!activeId) return null;
    return items.find(i => i.id === activeId) || null;
  }, [activeId, items]);

  // Create new task handler
  const handleCreateTask = useCallback(async () => {
    if (onCreateItem) {
      onCreateItem();
      return;
    }

    // Create default task
    await createItem.mutateAsync({
      workspaceId,
      parentId,
      title: 'Nova Tarefa',
      itemType: 'task',
      status: 'todo',
    });
  }, [createItem, workspaceId, parentId, onCreateItem]);

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500">
        <AlertCircle size={48} className="mb-4" />
        <p className="text-lg font-medium">Erro ao carregar tarefas</p>
        <p className="text-sm text-gray-500 mt-2">
          {error instanceof Error ? error.message : 'Erro desconhecido'}
        </p>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500">Carregando tarefas...</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Quadro de Tarefas
        </h2>
        <button
          onClick={handleCreateTask}
          disabled={createItem.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 
                     text-white rounded-lg text-sm font-medium transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          {createItem.isPending ? 'Criando...' : 'Nova Tarefa'}
        </button>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 h-full min-w-max">
            {STATUS_COLUMNS.map(column => (
              <BoardColumn
                key={column.id}
                id={column.id}
                title={column.label}
                color={column.color}
                items={itemsByColumn[column.id] || []}
                onSelectItem={onSelectItem}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={dropAnimation}>
            {activeItem ? (
              <BoardCard
                item={activeItem}
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Stats footer */}
      <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 text-sm text-gray-500">
        {items.length} tarefas no total
        {updateItem.isPending && (
          <span className="ml-2 text-blue-600">• Atualizando...</span>
        )}
      </div>
    </div>
  );
}
