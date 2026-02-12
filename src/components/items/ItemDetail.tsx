// ============================================
// ItemDetail - Modal/Slide-over para editar items
// ============================================

import { useState, useCallback } from "react";
import { 
  X, 
  Check, 
  Flag, 
  Calendar, 
  Folder, 
  Clock,
  ChevronRight,
  Loader2,
  AlertCircle
} from "lucide-react";
import { EditorWrapper } from "../editor/EditorWrapper";
import { useItem, useUpdateItem } from "../../hooks";
import type { ItemId, ItemStatus } from "../../types";

interface ItemDetailProps {
  itemId: ItemId;
  isOpen: boolean;
  onClose: () => void;
}

// Status options
const STATUS_OPTIONS: { value: ItemStatus; label: string; color: string }[] = [
  { value: 'backlog', label: 'Backlog', color: 'bg-gray-100 text-gray-700' },
  { value: 'todo', label: 'To Do', color: 'bg-blue-100 text-blue-700' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'review', label: 'Review', color: 'bg-purple-100 text-purple-700' },
  { value: 'done', label: 'Done', color: 'bg-green-100 text-green-700' },
  { value: 'canceled', label: 'Canceled', color: 'bg-red-100 text-red-700' },
];

// Priority options
const PRIORITY_OPTIONS = [
  { value: 1, label: 'Lowest', color: 'text-gray-500' },
  { value: 2, label: 'Low', color: 'text-blue-600' },
  { value: 3, label: 'Medium', color: 'text-yellow-600' },
  { value: 4, label: 'High', color: 'text-orange-600' },
  { value: 5, label: 'Urgent', color: 'text-red-600' },
];

export function ItemDetail({ itemId, isOpen, onClose }: ItemDetailProps) {
  // Data fetching
  const { data: item, isLoading, error } = useItem(itemId);
  const updateItem = useUpdateItem();

  // Local state for editing
  const [localTitle, setLocalTitle] = useState(item?.title || "");
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  // Update local title when item changes
  const handleTitleChange = useCallback((newTitle: string) => {
    setLocalTitle(newTitle);
    if (item && newTitle !== item.title) {
      updateItem.mutate({
        itemId,
        updates: { title: newTitle },
      });
    }
  }, [item, itemId, updateItem]);

  // Handle status change
  const handleStatusChange = useCallback((status: ItemStatus) => {
    if (!item) return;
    updateItem.mutate({
      itemId,
      updates: { status },
    });
  }, [item, itemId, updateItem]);

  // Handle priority change
  const handlePriorityChange = useCallback((priority: number) => {
    if (!item) return;
    updateItem.mutate({
      itemId,
      updates: { priority },
    });
  }, [item, itemId, updateItem]);

  // Handle due date change
  const handleDueDateChange = useCallback((date: string) => {
    if (!item) return;
    const timestamp = date ? new Date(date).getTime() : null;
    updateItem.mutate({
      itemId,
      updates: { dueDate: timestamp },
    });
  }, [item, itemId, updateItem]);

  if (!isOpen) return null;

  // Loading state
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end">
        <div className="absolute inset-0 bg-black/50" onClick={onClose} />
        <div className="relative w-full max-w-3xl bg-white dark:bg-gray-900 h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  // Error state
  if (error || !item) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end">
        <div className="absolute inset-0 bg-black/50" onClick={onClose} />
        <div className="relative w-full max-w-3xl bg-white dark:bg-gray-900 h-full flex flex-col items-center justify-center p-8">
          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
          <p className="text-red-600 font-medium">Erro ao carregar item</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
          >
            Fechar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 transition-opacity" 
        onClick={onClose} 
      />
      
      {/* Panel */}
      <div className="relative w-full max-w-4xl bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Folder className="w-4 h-4" />
            <span>Item</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-gray-900 dark:text-white font-medium">
              {item.title || 'Sem título'}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            {updateItem.isPending && (
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex">
          {/* Main content */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Title */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              {isEditingTitle ? (
                <input
                  type="text"
                  value={localTitle}
                  onChange={(e) => setLocalTitle(e.target.value)}
                  onBlur={() => {
                    handleTitleChange(localTitle);
                    setIsEditingTitle(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleTitleChange(localTitle);
                      setIsEditingTitle(false);
                    }
                  }}
                  autoFocus
                  className="w-full text-2xl font-bold bg-transparent border-none outline-none
                           text-gray-900 dark:text-white placeholder-gray-400"
                />
              ) : (
                <h1
                  onClick={() => setIsEditingTitle(true)}
                  className="text-2xl font-bold text-gray-900 dark:text-white cursor-pointer
                           hover:bg-gray-50 dark:hover:bg-gray-800 -mx-2 px-2 py-1 rounded"
                >
                  {item.title || 'Sem título'}
                </h1>
              )}
            </div>

            {/* Editor */}
            <div className="flex-1 overflow-hidden">
              <EditorWrapper 
                itemId={itemId} 
                onTitleChange={handleTitleChange}
              />
            </div>
          </div>

          {/* Sidebar - Properties */}
          <div className="w-72 border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 overflow-y-auto">
            <div className="p-4 space-y-6">
              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">
                  Status
                </label>
                <div className="space-y-1">
                  {STATUS_OPTIONS.map(option => (
                    <button
                      key={option.value}
                      onClick={() => handleStatusChange(option.value)}
                      className={`
                        w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm
                        transition-colors
                        ${item.status === option.value 
                          ? option.color + ' ring-1 ring-offset-1' 
                          : 'hover:bg-white dark:hover:bg-gray-700'
                        }
                      `}
                    >
                      {item.status === option.value && (
                        <Check className="w-4 h-4" />
                      )}
                      <span className={item.status === option.value ? '' : 'text-gray-700 dark:text-gray-300'}>
                        {option.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">
                  Prioridade
                </label>
                <div className="flex items-center gap-2">
                  <Flag className="w-4 h-4 text-gray-400" />
                  <select
                    value={item.priority || ''}
                    onChange={(e) => handlePriorityChange(Number(e.target.value))}
                    className="flex-1 bg-white dark:bg-gray-700 border border-gray-200 
                             dark:border-gray-600 rounded-lg px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sem prioridade</option>
                    {PRIORITY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Due Date */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">
                  Data de Entrega
                </label>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <input
                    type="date"
                    value={item.dueDate ? new Date(item.dueDate).toISOString().split('T')[0] : ''}
                    onChange={(e) => handleDueDateChange(e.target.value)}
                    className="flex-1 bg-white dark:bg-gray-700 border border-gray-200 
                             dark:border-gray-600 rounded-lg px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="space-y-2 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3 h-3" />
                    <span>Criado: {new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3 h-3" />
                    <span>Atualizado: {new Date(item.updatedAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
