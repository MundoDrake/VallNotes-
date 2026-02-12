// ============================================
// Sidebar - Navegação Baseada no Banco de Dados
// ============================================

import { useState, useCallback } from "react";
import { 
  Plus, 
  Search, 
  ChevronRight, 
  ChevronDown, 
  Folder, 
  FileText, 
  Database,
  CheckSquare,
  MoreHorizontal,
  Loader2
} from "lucide-react";
import { useItemsByParent, useCreateItem } from "../../hooks";
import type { Item, ItemId, ItemType } from "../../types";

interface SidebarProps {
  workspaceId: string;
  selectedItemId?: ItemId | null;
  onSelectItem?: (item: Item) => void;
  onCreateItem?: () => void;
}

export function Sidebar({ 
  workspaceId, 
  selectedItemId, 
  onSelectItem,
  onCreateItem 
}: SidebarProps) {
  // State
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<ItemId>>(new Set());

  // Data fetching
  const { data: rootItems = [], isLoading: isLoadingRoot } = useItemsByParent(null);
  const createItem = useCreateItem();

  // Toggle expand/collapse
  const toggleExpanded = useCallback((itemId: ItemId) => {
    setExpandedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }, []);

  // Handle item click
  const handleItemClick = useCallback((item: Item) => {
    // Toggle expand for folders
    if (item.type === 'folder' || item.type === 'database') {
      toggleExpanded(item.id);
    }
    onSelectItem?.(item);
  }, [onSelectItem, toggleExpanded]);

  // Create new item
  const handleCreateItem = useCallback(async (parentId: ItemId | null, type: ItemType) => {
    if (onCreateItem) {
      onCreateItem();
      return;
    }

    const title = type === 'folder' ? 'Nova Pasta' : 
                  type === 'task' ? 'Nova Tarefa' : 'Nova Nota';

    await createItem.mutateAsync({
      workspaceId,
      parentId,
      title,
      itemType: type,
    });
  }, [createItem, workspaceId, onCreateItem]);

  // Filter items by search
  const filteredItems = searchQuery 
    ? rootItems.filter(item => 
        item.title?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : rootItems;

  return (
    <aside className="w-80 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white">Workspace</h2>
          <button
            onClick={() => handleCreateItem(null, 'file')}
            disabled={createItem.isPending}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 
                       text-white rounded-lg text-sm transition-colors
                       disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Novo
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-700 
                       border border-gray-200 dark:border-gray-600 rounded-lg
                       text-sm placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-blue-500
                       dark:text-white"
          />
        </div>
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto p-2">
        {isLoadingRoot ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm">
            {searchQuery ? 'Nenhum item encontrado' : 'Nenhum item ainda'}
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredItems.map(item => (
              <SidebarItem
                key={item.id}
                item={item}
                depth={0}
                selectedItemId={selectedItemId}
                expandedIds={expandedIds}
                onToggleExpand={toggleExpanded}
                onSelect={handleItemClick}
                onCreateChild={handleCreateItem}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500">
        {rootItems.length} itens
      </div>
    </aside>
  );
}

// ============================================
// Recursive Sidebar Item Component
// ============================================

interface SidebarItemProps {
  item: Item;
  depth: number;
  selectedItemId?: ItemId | null;
  expandedIds: Set<ItemId>;
  onToggleExpand: (id: ItemId) => void;
  onSelect: (item: Item) => void;
  onCreateChild: (parentId: ItemId, type: ItemType) => void;
}

function SidebarItem({
  item,
  depth,
  selectedItemId,
  expandedIds,
  onToggleExpand,
  onSelect,
  onCreateChild,
}: SidebarItemProps) {
  const isExpanded = expandedIds.has(item.id);
  const isSelected = selectedItemId === item.id;
  const hasChildren = item.type === 'folder' || item.type === 'database';

  // Fetch children if expanded
  const { data: children = [], isLoading: isLoadingChildren } = useItemsByParent(
    hasChildren && isExpanded ? item.id : null
  );

  // Icon based on type
  const getIcon = () => {
    switch (item.type) {
      case 'folder':
        return <Folder className="w-4 h-4 text-yellow-500" />;
      case 'database':
        return <Database className="w-4 h-4 text-purple-500" />;
      case 'task':
        return <CheckSquare className="w-4 h-4 text-green-500" />;
      default:
        return <FileText className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div>
      {/* Item row */}
      <div
        className={`
          group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer
          transition-colors text-sm
          ${isSelected 
            ? "bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100" 
            : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
          }
        `}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
        onClick={() => onSelect(item)}
      >
        {/* Expand/collapse button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand(item.id);
          }}
          className={`
            w-4 h-4 flex items-center justify-center rounded
            hover:bg-gray-200 dark:hover:bg-gray-600
            transition-transform
            ${hasChildren ? '' : 'invisible'}
          `}
        >
          {isExpanded ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
        </button>

        {/* Icon */}
        {getIcon()}

        {/* Title */}
        <span className="flex-1 truncate font-medium">
          {item.title || 'Sem título'}
        </span>

        {/* Actions menu */}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCreateChild(item.id, 'file');
            }}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
            title="Criar item filho"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
          >
            <MoreHorizontal className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Children */}
      {hasChildren && isExpanded && (
        <div className="mt-0.5">
          {isLoadingChildren ? (
            <div className="pl-8 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
            </div>
          ) : children.length === 0 ? (
            <div className="pl-8 py-1 text-xs text-gray-400">
              Vazio
            </div>
          ) : (
            children.map(child => (
              <SidebarItem
                key={child.id}
                item={child}
                depth={depth + 1}
                selectedItemId={selectedItemId}
                expandedIds={expandedIds}
                onToggleExpand={onToggleExpand}
                onSelect={onSelect}
                onCreateChild={onCreateChild}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
