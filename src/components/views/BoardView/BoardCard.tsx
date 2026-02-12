// ============================================
// BoardCard - Card do Kanban
// ============================================

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, Flag } from 'lucide-react';
import type { Item } from '../../../types';

interface BoardCardProps {
  item: Item;
  onClick?: () => void;
  isOverlay?: boolean;
}

// Priority labels and colors
const PRIORITY_CONFIG: Record<number, { label: string; color: string }> = {
  1: { label: 'Lowest', color: 'text-gray-500 bg-gray-100' },
  2: { label: 'Low', color: 'text-blue-600 bg-blue-100' },
  3: { label: 'Medium', color: 'text-yellow-600 bg-yellow-100' },
  4: { label: 'High', color: 'text-orange-600 bg-orange-100' },
  5: { label: 'Urgent', color: 'text-red-600 bg-red-100' },
};

export function BoardCard({
  item,
  onClick,
  isOverlay = false,
}: BoardCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    data: {
      type: 'Card',
      item,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // Priority config
  const priorityConfig = item.priority ? PRIORITY_CONFIG[item.priority] : null;

  // Format due date
  const formattedDate = item.dueDate
    ? new Date(item.dueDate).toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'short',
      })
    : null;

  // Check if overdue
  const isOverdue = item.dueDate && new Date(item.dueDate) < new Date();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`
        bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700
        shadow-sm hover:shadow-md transition-all cursor-pointer
        ${isOverlay ? 'shadow-lg ring-2 ring-blue-500 rotate-2' : ''}
        ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}
      `}
    >
      {/* Title */}
      <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100 mb-2 line-clamp-2">
        {item.title || 'Sem título'}
      </h4>

      {/* Footer with priority and date */}
      <div className="flex items-center justify-between gap-2">
        {/* Priority Badge */}
        {priorityConfig && (
          <span
            className={`
              inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium
              ${priorityConfig.color}
            `}
          >
            <Flag className="w-3 h-3" />
            {priorityConfig.label}
          </span>
        )}

        {/* Due Date */}
        {formattedDate && (
          <div className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
            <Calendar className="w-3 h-3" />
            <span>{formattedDate}</span>
          </div>
        )}
      </div>
    </div>
  );
}
