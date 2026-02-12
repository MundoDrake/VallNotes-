// ============================================
// CalendarView - Visualização Mensal de Prazos
// ============================================

import { useState, useMemo, useCallback } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
  isToday,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { useDroppable, useDraggable, DndContext, DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useItems, useCreateItem, useUpdateItem } from "../../../hooks";
import type { Item, ItemId } from "../../../types";
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from "lucide-react";

interface CalendarViewProps {
  workspaceId: string;
  onSelectItem?: (item: Item) => void;
  onCreateItem?: (date: Date) => void;
}

// Priority colors
const PRIORITY_COLORS: Record<number, string> = {
  1: 'border-gray-300 bg-gray-50',
  2: 'border-blue-300 bg-blue-50',
  3: 'border-yellow-300 bg-yellow-50',
  4: 'border-orange-300 bg-orange-50',
  5: 'border-red-300 bg-red-50',
};

const PRIORITY_DOTS: Record<number, string> = {
  1: 'bg-gray-400',
  2: 'bg-blue-500',
  3: 'bg-yellow-500',
  4: 'bg-orange-500',
  5: 'bg-red-500',
};

export function CalendarView({ workspaceId, onSelectItem, onCreateItem }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();

  // Calculate calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const calendarStart = startOfWeek(monthStart, { locale: ptBR });
    const calendarEnd = endOfWeek(monthEnd, { locale: ptBR });

    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentDate]);

  // Fetch items for the month
  const monthStart = startOfMonth(currentDate).getTime();
  const monthEnd = endOfMonth(currentDate).getTime();
  
  const { data: items = [], isLoading } = useItems({
    workspaceId,
    dueAfter: monthStart,
    dueBefore: monthEnd,
  });

  // Group items by day
  const itemsByDay = useMemo(() => {
    const map: Record<string, Item[]> = {};
    items.forEach(item => {
      if (item.dueDate) {
        const dayKey = format(item.dueDate, 'yyyy-MM-dd');
        if (!map[dayKey]) map[dayKey] = [];
        map[dayKey].push(item);
      }
    });
    return map;
  }, [items]);

  // Navigation
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());

  // Handle drag end (move item to different day)
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const itemId = active.id as ItemId;
    const targetDate = over.id as string; // Format: yyyy-MM-dd

    if (targetDate && targetDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const newDueDate = new Date(targetDate).getTime();
      updateItem.mutate({
        itemId,
        updates: { dueDate: newDueDate },
      });
    }
  }, [updateItem]);

  // Handle day click (create new item)
  const handleDayClick = useCallback((day: Date) => {
    if (onCreateItem) {
      onCreateItem(day);
    } else {
      createItem.mutate({
        workspaceId,
        title: `Tarefa ${format(day, 'dd/MM')}`,
        itemType: 'task',
        dueDate: day.getTime(),
      });
    }
  }, [createItem, workspaceId, onCreateItem]);

  // Week day headers
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white capitalize">
            {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={prevMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={goToToday}
              className="px-3 py-1.5 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 
                       rounded-lg transition-colors"
            >
              Hoje
            </button>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-500">
          <CalendarIcon className="w-4 h-4" />
          <span>{items.length} items com prazo este mês</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <DndContext onDragEnd={handleDragEnd}>
        <div className="flex-1 overflow-auto p-6">
          {/* Week day headers */}
          <div className="grid grid-cols-7 gap-px mb-2">
            {weekDays.map(day => (
              <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-px bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            {calendarDays.map((day) => {
              const dayKey = format(day, 'yyyy-MM-dd');
              const dayItems = itemsByDay[dayKey] || [];
              const isCurrentMonth = isSameMonth(day, currentDate);
              const isTodayDate = isToday(day);

              return (
                <CalendarDay
                  key={dayKey}
                  day={day}
                  items={dayItems}
                  isCurrentMonth={isCurrentMonth}
                  isToday={isTodayDate}
                  onItemClick={onSelectItem}
                  onDayClick={() => handleDayClick(day)}
                />
              );
            })}
          </div>
        </div>
      </DndContext>
    </div>
  );
}

// ============================================
// Calendar Day Component
// ============================================

interface CalendarDayProps {
  day: Date;
  items: Item[];
  isCurrentMonth: boolean;
  isToday: boolean;
  onItemClick?: (item: Item) => void;
  onDayClick: () => void;
}

function CalendarDay({ day, items, isCurrentMonth, isToday, onItemClick, onDayClick }: CalendarDayProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: format(day, 'yyyy-MM-dd'),
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        min-h-[120px] bg-white dark:bg-gray-900 p-2 relative
        ${isCurrentMonth ? '' : 'bg-gray-50 dark:bg-gray-800/50'}
        ${isOver ? 'ring-2 ring-blue-500 ring-inset' : ''}
        ${isToday ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}
      `}
    >
      {/* Day number */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={onDayClick}
          className={`
            w-7 h-7 flex items-center justify-center text-sm rounded-full
            transition-colors
            ${isToday 
              ? 'bg-blue-600 text-white font-bold' 
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }
            ${!isCurrentMonth ? 'text-gray-400' : ''}
          `}
        >
          {format(day, 'd')}
        </button>
        
        {items.length > 0 && (
          <span className="text-xs text-gray-400">{items.length}</span>
        )}
      </div>

      {/* Items */}
      <div className="space-y-1">
        {items.slice(0, 4).map(item => (
          <CalendarItem 
            key={item.id} 
            item={item} 
            onClick={() => onItemClick?.(item)} 
          />
        ))}
        {items.length > 4 && (
          <div className="text-xs text-gray-400 pl-1">
            +{items.length - 4} mais
          </div>
        )}
      </div>

      {/* Add button on hover */}
      <button
        onClick={onDayClick}
        className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 
                 hover:opacity-100 focus:opacity-100
                 p-1.5 bg-blue-600 text-white rounded-full shadow-lg
                 transition-all hover:scale-110"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}

// ============================================
// Calendar Item Component (Draggable)
// ============================================

interface CalendarItemProps {
  item: Item;
  onClick: () => void;
}

function CalendarItem({ item, onClick }: CalendarItemProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
  });

  const style = transform ? {
    transform: CSS.Transform.toString(transform),
  } : undefined;

  const priorityColor = item.priority ? PRIORITY_COLORS[item.priority] : 'border-gray-200 bg-white';
  const priorityDot = item.priority ? PRIORITY_DOTS[item.priority] : 'bg-gray-300';

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onClick}
      style={style}
      className={`
        group flex items-center gap-1.5 px-2 py-1.5 rounded border text-xs
        cursor-pointer hover:shadow-md transition-all
        ${priorityColor}
        ${isDragging ? 'opacity-50 shadow-lg' : ''}
      `}
    >
      <div className={`w-1.5 h-1.5 rounded-full ${priorityDot} flex-shrink-0`} />
      <span className="flex-1 truncate text-gray-700 dark:text-gray-300">
        {item.title || 'Sem título'}
      </span>
    </div>
  );
}
