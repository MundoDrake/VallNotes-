// ============================================
// ItemRelations - UI para gerenciar dependências
// ============================================

import { useState, useCallback } from "react";
import { useItem, useSearch } from "../../hooks";
import { relationApi } from "../../services/api";
import type { Item, ItemId, RelationType } from "../../types";
import { 
  Link2, 
  Plus, 
  X, 
  AlertCircle, 
  ArrowRight,
  Loader2,
  Search,
  XCircle,
  GitBranch
} from "lucide-react";

interface ItemRelationsProps {
  itemId: ItemId;
}

const RELATION_TYPES: { type: RelationType; label: string; description: string; icon: React.ReactNode }[] = [
  { 
    type: 'blocks', 
    label: 'Bloqueia', 
    description: 'Este item bloqueia outro',
    icon: <AlertCircle className="w-4 h-4 text-orange-500" />
  },
  { 
    type: 'blocked_by', 
    label: 'Bloqueado por', 
    description: 'Este item está bloqueado por outro',
    icon: <XCircle className="w-4 h-4 text-red-500" />
  },
  { 
    type: 'relates_to', 
    label: 'Relacionado a', 
    description: 'Relação genérica entre items',
    icon: <Link2 className="w-4 h-4 text-blue-500" />
  },
  { 
    type: 'parent', 
    label: 'Parente', 
    description: 'Item pai na hierarquia',
    icon: <GitBranch className="w-4 h-4 text-purple-500" />
  },
];

export function ItemRelations({ itemId }: ItemRelationsProps) {
  const { data: item, isLoading: isLoadingItem } = useItem(itemId);
  const [showAddRelation, setShowAddRelation] = useState(false);
  const [selectedRelationType, setSelectedRelationType] = useState<RelationType>('relates_to');
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Search for items to relate
  const { data: searchResults = [] } = useSearch(
    item?.workspaceId || '',
    searchQuery
  );

  // Create relation
  const handleCreateRelation = useCallback(async (targetItemId: ItemId) => {
    if (!item) return;
    
    setIsCreating(true);
    try {
      await relationApi.createRelation({
        sourceId: itemId,
        targetId: targetItemId,
        relationType: selectedRelationType,
      });
      setShowAddRelation(false);
      setSearchQuery("");
    } catch (error) {
      console.error('Failed to create relation:', error);
    } finally {
      setIsCreating(false);
    }
  }, [item, itemId, selectedRelationType]);

  // Delete relation
  const handleDeleteRelation = useCallback(async (targetId: ItemId, relationType: string) => {
    try {
      await relationApi.deleteRelation(itemId, targetId, relationType);
    } catch (error) {
      console.error('Failed to delete relation:', error);
    }
  }, [itemId]);

  if (isLoadingItem) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-8 text-gray-500">
        Item não encontrado
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Links e Dependências
        </h3>
        <button
          onClick={() => setShowAddRelation(true)}
          className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 
                   text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Adicionar Link
        </button>
      </div>

      {/* Add Relation Modal */}
      {showAddRelation && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium text-gray-900 dark:text-white">Nova Relação</h4>
            <button
              onClick={() => setShowAddRelation(false)}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Relation Type Selection */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            {RELATION_TYPES.map(({ type, label, description, icon }) => (
              <button
                key={type}
                onClick={() => setSelectedRelationType(type)}
                className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all
                  ${selectedRelationType === type 
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
              >
                {icon}
                <div>
                  <div className="font-medium text-sm text-gray-900 dark:text-white">{label}</div>
                  <div className="text-xs text-gray-500">{description}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar item para vincular..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-900 border 
                       border-gray-200 dark:border-gray-700 rounded-lg text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
          </div>

          {/* Search Results */}
          {searchQuery && (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="text-center py-4 text-gray-500 text-sm">
                  Nenhum item encontrado
                </div>
              ) : (
                searchResults
                  .filter((result: Item) => result.id !== itemId)
                  .map((result: Item) => (
                    <button
                      key={result.id}
                      onClick={() => handleCreateRelation(result.id)}
                      disabled={isCreating}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg
                               hover:bg-gray-100 dark:hover:bg-gray-700 
                               transition-colors text-left disabled:opacity-50"
                    >
                      <Link2 className="w-4 h-4 text-gray-400" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 dark:text-white truncate">
                          {result.title || 'Sem título'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {result.type} • {result.status || 'Sem status'}
                        </div>
                      </div>
                      {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
                    </button>
                  ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Relations List by Type */}
      <div className="space-y-4">
        {RELATION_TYPES.map(({ type, label, icon }) => {
          // In a real app, these would come from the API
          // For now, showing empty state
          const relations: Item[] = []; // TODO: Fetch from backend

          return (
            <div key={type} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                {icon}
                <span className="font-medium text-sm text-gray-900 dark:text-white">{label}</span>
                <span className="ml-auto text-xs text-gray-500 bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                  {relations.length}
                </span>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {relations.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-400 text-center">
                    Nenhuma relação
                  </div>
                ) : (
                  relations.map(relatedItem => (
                    <div
                      key={relatedItem.id}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 group"
                    >
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 dark:text-white truncate">
                          {relatedItem.title || 'Sem título'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {relatedItem.status}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteRelation(relatedItem.id, type)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 
                                 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Backlinks Section */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
        <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
          <GitBranch className="w-4 h-4" />
          Backlinks
        </h4>
        <p className="text-sm text-gray-500">
          Items que referenciam este item aparecerão aqui automaticamente.
        </p>
      </div>
    </div>
  );
}
