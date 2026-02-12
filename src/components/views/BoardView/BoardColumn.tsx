// ============================================
// BoardColumn - Coluna do Kanban
// ============================================

import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { Item } from '../../../types';
import { BoardCard } from './BoardCard';

interface BoardColumnProps {
  id: string;
  title: string;
  color: string;
  items: Item[];
  onSelectItem?: (item: Item) => void;
}

export function BoardColumn({
  id,
  title,
  color,
  items,
  onSelectItem,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: id,
  });

  // Color classes for header
  const colorClasses: Record<string, string> = {
    gray: 'bg-gray-100 border-gray-200 dark:bg-gray-800 dark:border-gray-700',
    blue: 'bg-blue-100 border-blue-200 dark:bg-blue-900/30 dark:border-blue-800',
    yellow: 'bg-yellow-100 border-yellow-200 dark:bg-yellow-900/30 dark:border-yellow-800',
    green: 'bg-green-100 border-green-200 dark:bg-green-900/30 dark:border-green-800',
    red: 'bg-red-100 border-red-200 dark:bg-red-900/30 dark:border-red-800',
    purple: 'bg-purple-100 border-purple-200 dark:bg-purple-900/30 dark:border-purple-800',
  };

  const headerClass = colorClasses[color] || colorClasses.gray;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col w-72 min-w-72 max-w-72 bg-gray-50 dark:bg-gray-800/50 
                  rounded-lg border border-gray-200 dark:border-gray-700
                  ${isOver ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}`}
    >
      {/* Header */}
      <div className={`px-3 py-2 rounded-t-lg border-b ${headerClass}`}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">
            {title}
          </h3>
          <span className="text-xs text-gray-500 bg-white dark:bg-gray-700 px-2 py-0.5 rounded-full">
            {items.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[100px]">
        <SortableContext
          items={items.map(i => i.id)}
          strategy={verticalListSortingStrategy}
        >
          {items.map(item => (
            <BoardCard
              key={item.id}
              item={item}
              onClick={() => onSelectItem?.(item)}
            />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">
            Arraste cards aqui
          </div>
        )}
      </div>
    </div>
  );
}
