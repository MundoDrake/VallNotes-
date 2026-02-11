import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar } from 'lucide-react';
import type { PropertyDefinition } from '../../types';
import { getColorClasses } from '../../utils/propertyColors';

interface NoteItem {
  id: string;
  title: string;
  relativePath: string;
  status: string | null;
  priority: string | null;
  dueDate: string | null;
}

interface KanbanCardProps {
  note: NoteItem;
  priorityProp?: PropertyDefinition;
  onClick?: () => void;
  isOverlay?: boolean;
}

export function KanbanCard({
  note,
  priorityProp,
  onClick,
  isOverlay = false,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: note.id,
    data: {
      type: 'Card',
      note,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // Encontra a opção de prioridade
  const priorityOption = priorityProp?.options?.find(
    opt => opt.value === note.priority
  );
  const priorityColors = priorityOption ? getColorClasses(priorityOption.color) : getColorClasses('gray');

  // Formata data
  const formattedDate = note.dueDate
    ? new Date(note.dueDate).toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'short',
      })
    : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`
        bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700
        shadow-sm hover:shadow-md transition-shadow cursor-pointer
        ${isOverlay ? 'shadow-lg ring-2 ring-blue-500 rotate-2' : ''}
      `}
    >
      {/* Título */}
      <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100 mb-2 line-clamp-2">
        {note.title}
      </h4>

      {/* Footer com prioridade e data */}
      <div className="flex items-center justify-between gap-2">
        {/* Badge de Prioridade */}
        {note.priority && priorityOption && (
          <span
            className={`
              inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
              ${priorityColors.bg} ${priorityColors.text}
            `}
          >
            {priorityOption.label}
          </span>
        )}

        {/* Data */}
        {formattedDate && (
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Calendar size={12} />
            <span>{formattedDate}</span>
          </div>
        )}
      </div>
    </div>
  );
}
