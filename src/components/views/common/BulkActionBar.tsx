// ============================================
// BulkActionBar - Barra de Ações em Massa
// ============================================

import { useState, useCallback } from "react";
import { 
  X, 
  Trash2, 
  Move, 
  CheckSquare, 
  AlertTriangle,
  Loader2
} from "lucide-react";
import { useBatchUpdate, useBatchDelete } from "../../../hooks";
import type { Item, ItemStatus } from "../../../types";

interface BulkActionBarProps {
  selectedItems: Item[];
  onClearSelection: () => void;
  onActionComplete?: () => void;
}

const STATUS_OPTIONS: { value: ItemStatus; label: string; color: string }[] = [
  { value: 'backlog', label: 'Backlog', color: 'bg-gray-100 text-gray-700' },
  { value: 'todo', label: 'To Do', color: 'bg-blue-100 text-blue-700' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'review', label: 'Review', color: 'bg-purple-100 text-purple-700' },
  { value: 'done', label: 'Done', color: 'bg-green-100 text-green-700' },
  { value: 'canceled', label: 'Canceled', color: 'bg-red-100 text-red-700' },
];

export function BulkActionBar({ 
  selectedItems, 
  onClearSelection,
  onActionComplete 
}: BulkActionBarProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  
  const batchUpdate = useBatchUpdate();
  const batchDelete = useBatchDelete();

  const itemIds = selectedItems.map(item => item.id);
  const count = selectedItems.length;

  // Handle status change
  const handleStatusChange = useCallback(async (status: ItemStatus) => {
    await batchUpdate.mutateAsync({
      itemIds,
      updates: { status },
    });
    setShowStatusDropdown(false);
    onClearSelection();
    onActionComplete?.();
  }, [batchUpdate, itemIds, onClearSelection, onActionComplete]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    await batchDelete.mutateAsync(itemIds);
    setShowDeleteConfirm(false);
    onClearSelection();
    onActionComplete?.();
  }, [batchDelete, itemIds, onClearSelection, onActionComplete]);

  // Handle move (placeholder - would open a modal)
  const handleMove = useCallback(() => {
    console.log('Move items:', itemIds);
    // TODO: Open move modal
  }, [itemIds]);

  if (count === 0) return null;

  const isProcessing = batchUpdate.isPending || batchDelete.isPending;

  return (
    <>
      {/* Main Action Bar */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div className="flex items-center gap-2 px-4 py-3 bg-gray-900 dark:bg-gray-800 
                      text-white rounded-xl shadow-2xl border border-gray-700">
          {/* Count */}
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-800 dark:bg-gray-700 
                        rounded-lg mr-2">
            <CheckSquare className="w-4 h-4 text-blue-400" />
            <span className="font-medium">{count} selecionado{count !== 1 ? 's' : ''}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {/* Status Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                disabled={isProcessing}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm
                         hover:bg-gray-800 dark:hover:bg-gray-700 transition-colors
                         disabled:opacity-50"
              >
                <CheckSquare className="w-4 h-4" />
                <span>Status</span>
              </button>

              {showStatusDropdown && (
                <div className="absolute bottom-full left-0 mb-2 w-48 bg-white dark:bg-gray-800 
                              rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 
                              overflow-hidden">
                  {STATUS_OPTIONS.map(option => (
                    <button
                      key={option.value}
                      onClick={() => handleStatusChange(option.value)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left
                               hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <span className={`w-2 h-2 rounded-full ${option.color.replace('text-', 'bg-')}`} />
                      <span className="text-gray-900 dark:text-white">{option.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Move */}
            <button
              onClick={handleMove}
              disabled={isProcessing}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm
                       hover:bg-gray-800 dark:hover:bg-gray-700 transition-colors
                       disabled:opacity-50"
            >
              <Move className="w-4 h-4" />
              <span>Mover</span>
            </button>

            {/* Divider */}
            <div className="w-px h-6 bg-gray-700 mx-1" />

            {/* Delete */}
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isProcessing}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm
                       text-red-400 hover:bg-red-950/30 transition-colors
                       disabled:opacity-50"
            >
              {batchDelete.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span>Deletar</span>
            </button>
          </div>

          {/* Divider */}
          <div className="w-px h-6 bg-gray-700 mx-1" />

          {/* Clear */}
          <button
            onClick={onClearSelection}
            disabled={isProcessing}
            className="p-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-700 
                     transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowDeleteConfirm(false)}
          />

          {/* Modal */}
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-xl 
                        shadow-2xl border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full 
                            flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Deletar {count} item{count !== 1 ? 's' : ''}?
                </h3>
                <p className="text-sm text-gray-500">
                  Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mb-6 max-h-32 overflow-y-auto">
              <ul className="space-y-1">
                {selectedItems.map(item => (
                  <li key={item.id} className="text-sm text-gray-600 dark:text-gray-400 truncate">
                    • {item.title || 'Sem título'}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={batchDelete.isPending}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300
                         hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors
                         disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={batchDelete.isPending}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 
                         hover:bg-red-700 text-white rounded-lg transition-colors
                         disabled:opacity-50"
              >
                {batchDelete.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Deletar {count} item{count !== 1 ? 's' : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
