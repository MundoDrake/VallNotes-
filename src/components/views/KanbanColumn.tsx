import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { PropertyDefinition } from '../../types';
import { KanbanCard } from './KanbanCard';

interface NoteItem {
  id: string;
  title: string;
  relativePath: string;
  status: string | null;
  priority: string | null;
  dueDate: string | null;
}

interface KanbanColumnProps {
  id: string;
  title: string;
  color: string;
  notes: NoteItem[];
  priorityProp?: PropertyDefinition;
  onSelectNote: (relativePath: string) => void;
}

export function KanbanColumn({
  id,
  title,
  color,
  notes,
  priorityProp,
  onSelectNote,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: id,
  });

  // Cores para o header
  const colorClasses: Record<string, string> = {
    gray: 'bg-gray-100 border-gray-200',
    blue: 'bg-blue-100 border-blue-200',
    yellow: 'bg-yellow-100 border-yellow-200',
    green: 'bg-green-100 border-green-200',
    red: 'bg-red-100 border-red-200',
    purple: 'bg-purple-100 border-purple-200',
  };

  const headerClass = colorClasses[color] || colorClasses.gray;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col w-72 min-w-72 max-w-72 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 ${
        isOver ? 'ring-2 ring-blue-500 ring-opacity-50' : ''
      }`}
    >
      {/* Header */}
      <div className={`px-3 py-2 rounded-t-lg border-b ${headerClass}`}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">
            {title}
          </h3>
          <span className="text-xs text-gray-500 bg-white dark:bg-gray-700 px-2 py-0.5 rounded-full">
            {notes.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[100px]">
        <SortableContext
          items={notes.map(n => n.id)}
          strategy={verticalListSortingStrategy}
        >
          {notes.map(note => (
            <KanbanCard
              key={note.id}
              note={note}
              priorityProp={priorityProp}
              onClick={() => onSelectNote(note.relativePath)}
            />
          ))}
        </SortableContext>

        {notes.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">
            Arraste cards aqui
          </div>
        )}
      </div>
    </div>
  );
}
