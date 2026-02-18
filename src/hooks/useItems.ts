// ============================================
// useItems Hook - TanStack Query + Optimistic UI
// SQLite as Source of Truth v3.0
// ============================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemApi, migrationApi } from '../services/api';
import { useItemsStore } from '../stores/itemsStore';
import type { Item, ItemId, ItemFilters, ItemPropertyUpdate } from '../types';

// ============================================
// Query Keys
// ============================================

export const itemsKeys = {
  all: ['items'] as const,
  list: (filters?: ItemFilters) => [...itemsKeys.all, 'list', filters] as const,
  detail: (id: ItemId) => [...itemsKeys.all, 'detail', id] as const,
  byParent: (parentId: ItemId | null) => [...itemsKeys.all, 'byParent', parentId] as const,
  byWorkspace: (workspaceId: string) => [...itemsKeys.all, 'byWorkspace', workspaceId] as const,
};

// ============================================
// Queries
// ============================================

export function useItems(filters: ItemFilters = {}) {
  return useQuery({
    queryKey: itemsKeys.list(filters),
    queryFn: () => itemApi.getItems(filters),
    staleTime: 0, // Sem stale time para dados de lista - garante atualização imediata
    gcTime: 5 * 60 * 1000,
  });
}

export function useItem(itemId: ItemId | null) {
  return useQuery({
    queryKey: itemsKeys.detail(itemId || ''),
    queryFn: () => itemApi.getItem(itemId!),
    enabled: !!itemId,
    staleTime: 30 * 1000,
  });
}

export function useItemsByParent(parentId: ItemId | null) {
  return useQuery({
    queryKey: itemsKeys.byParent(parentId),
    queryFn: () => itemApi.getItemsByParent(parentId),
    staleTime: 0, // Sem stale time para garantir atualização imediata
  });
}

export function useWorkspaceItems(workspaceId: string) {
  return useQuery({
    queryKey: itemsKeys.byWorkspace(workspaceId),
    queryFn: () => itemApi.getWorkspaceItems(workspaceId),
    enabled: !!workspaceId,
    staleTime: 0, // Sem stale time para garantir atualização imediata
  });
}

// ============================================
// Create Mutation
// ============================================

export function useCreateItem() {
  const queryClient = useQueryClient();
  const addItemToStore = useItemsStore((state) => state.addItem);

  return useMutation({
    mutationFn: itemApi.createItem,
    
    onMutate: async (newItem) => {
      // Cancelar TODAS as queries de items, não só a base
      await queryClient.cancelQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      // Snapshot de todas as queries relevantes para rollback
      const previousQueries = queryClient.getQueriesData<Item[]>({
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      const tempItem: Item = {
        id: `temp-${Date.now()}`,
        workspaceId: newItem.workspaceId,
        parentId: newItem.parentId ?? null,
        type: newItem.itemType,
        title: newItem.title,
        status: newItem.status ?? null,
        priority: newItem.priority ?? null,
        dueDate: newItem.dueDate ?? null,
        properties: newItem.properties ?? {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Atualizar TODAS as queries de lista relevantes (incluindo as com filtros)
      queryClient.setQueriesData<Item[]>(
        { 
          predicate: (query) => {
            const key = query.queryKey;
            if (!Array.isArray(key) || key[0] !== 'items') return false;
            
            // Atualizar todas as queries de lista
            if (key[1] === 'list') return true;
            
            // Atualizar query byParent se aplicável
            if (key[1] === 'byParent' && key[2] === newItem.parentId) return true;
            
            return false;
          }
        },
        (old = []) => [...old, tempItem]
      );

      return { previousQueries, tempId: tempItem.id };
    },

    onSuccess: (createdItem, _variables, context) => {
      // 1. Sincronizar com itemsStore
      addItemToStore(createdItem);
      
      // 2. Substituir item temporário pelo item real em todas as queries
      if (context?.tempId) {
        queryClient.setQueriesData<Item[]>(
          { 
            predicate: (query) => {
              const key = query.queryKey;
              return Array.isArray(key) && key[0] === 'items';
            }
          },
          (old = []) => old.map(item => 
            item.id === context.tempId ? createdItem : item
          )
        );
      }
    },

    onError: (err, _variables, context) => {
      console.error('Failed to create item:', err);
      // Rollback: restaurar todas as queries ao estado anterior
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },

    onSettled: (_data, _error, variables) => {
      // Invalidar TODAS as queries de items usando predicate
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });
      
      // Também invalidar queries específicas para garantir
      queryClient.invalidateQueries({ queryKey: itemsKeys.list() });
      if (variables.workspaceId) {
        queryClient.invalidateQueries({ queryKey: itemsKeys.byWorkspace(variables.workspaceId) });
      }
      if (variables.parentId) {
        queryClient.invalidateQueries({ queryKey: itemsKeys.byParent(variables.parentId) });
      }
    },
  });
}

// ============================================
// Update Mutation
// ============================================

export function useUpdateItem() {
  const queryClient = useQueryClient();
  const updateItemInStore = useItemsStore((state) => state.updateItem);

  return useMutation({
    mutationFn: ({ itemId, updates }: { itemId: ItemId; updates: ItemPropertyUpdate }) =>
      itemApi.updateItemProperties(itemId, updates),

    onMutate: async ({ itemId, updates }) => {
      await queryClient.cancelQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      const previousQueries = queryClient.getQueriesData<Item[]>({
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      queryClient.setQueriesData<Item[]>(
        { 
          predicate: (query) => {
            const key = query.queryKey;
            return Array.isArray(key) && key[0] === 'items';
          }
        },
        (old = []) => old.map((item) => 
          item.id === itemId ? { ...item, ...updates, updatedAt: Date.now() } : item
        )
      );

      return { previousQueries, itemId };
    },

    onSuccess: (_data, { itemId, updates }) => {
      // Sincronizar com itemsStore
      updateItemInStore(itemId, updates);
    },

    onError: (err, _variables, context) => {
      console.error('Failed to update item:', err);
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },

    onSettled: () => {
      // Invalidar TODAS as queries de items
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });
    },
  });
}

// ============================================
// Delete Mutation
// ============================================

export function useDeleteItem() {
  const queryClient = useQueryClient();
  const removeItemFromStore = useItemsStore((state) => state.removeItem);

  return useMutation({
    mutationFn: itemApi.deleteItem,

    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      const previousQueries = queryClient.getQueriesData<Item[]>({
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      queryClient.setQueriesData<Item[]>(
        { 
          predicate: (query) => {
            const key = query.queryKey;
            return Array.isArray(key) && key[0] === 'items';
          }
        },
        (old = []) => old.filter((item) => item.id !== itemId)
      );

      return { previousQueries, itemId };
    },

    onSuccess: (_data, itemId) => {
      // Sincronizar com itemsStore
      removeItemFromStore(itemId);
    },

    onError: (err, _variables, context) => {
      console.error('Failed to delete item:', err);
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },

    onSettled: () => {
      // Invalidar TODAS as queries de items
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });
    },
  });
}

// ============================================
// Move Mutation
// ============================================

export function useMoveItem() {
  const queryClient = useQueryClient();
  const moveItemInStore = useItemsStore((state) => state.moveItem);

  return useMutation({
    mutationFn: ({ itemId, newParentId }: { itemId: ItemId; newParentId: ItemId | null }) =>
      itemApi.moveItem(itemId, newParentId),

    onMutate: async ({ itemId, newParentId }) => {
      await queryClient.cancelQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      const previousQueries = queryClient.getQueriesData<Item[]>({
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      queryClient.setQueriesData<Item[]>(
        { 
          predicate: (query) => {
            const key = query.queryKey;
            return Array.isArray(key) && key[0] === 'items';
          }
        },
        (old = []) => old.map((item) => 
          item.id === itemId ? { ...item, parentId: newParentId, updatedAt: Date.now() } : item
        )
      );

      return { previousQueries, itemId, newParentId };
    },

    onSuccess: (_data, { itemId, newParentId }) => {
      // Sincronizar com itemsStore
      moveItemInStore(itemId, newParentId);
    },

    onError: (err, _variables, context) => {
      console.error('Failed to move item:', err);
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },

    onSettled: () => {
      // Invalidar TODAS as queries de items
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });
    },
  });
}

// ============================================
// Batch Update Mutation
// ============================================

export function useBatchUpdate() {
  const queryClient = useQueryClient();
  const updateItemInStore = useItemsStore((state) => state.updateItem);

  return useMutation({
    mutationFn: async ({ itemIds, updates }: { itemIds: ItemId[]; updates: ItemPropertyUpdate }) => {
      for (const itemId of itemIds) {
        await itemApi.updateItemProperties(itemId, updates);
      }
    },

    onMutate: async ({ itemIds, updates }) => {
      await queryClient.cancelQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      const previousQueries = queryClient.getQueriesData<Item[]>({
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      queryClient.setQueriesData<Item[]>(
        { 
          predicate: (query) => {
            const key = query.queryKey;
            return Array.isArray(key) && key[0] === 'items';
          }
        },
        (old = []) => old.map((item) => 
          itemIds.includes(item.id) ? { ...item, ...updates, updatedAt: Date.now() } : item
        )
      );

      return { previousQueries, itemIds, updates };
    },

    onSuccess: (_data, { itemIds, updates }) => {
      // Sincronizar com itemsStore
      itemIds.forEach(itemId => {
        updateItemInStore(itemId, updates);
      });
    },

    onError: (err, _variables, context) => {
      console.error('Failed batch update:', err);
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },

    onSettled: () => {
      // Invalidar TODAS as queries de items
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });
    },
  });
}

// ============================================
// Batch Delete Mutation
// ============================================

export function useBatchDelete() {
  const queryClient = useQueryClient();
  const removeItemFromStore = useItemsStore((state) => state.removeItem);

  return useMutation({
    mutationFn: async (itemIds: ItemId[]) => {
      for (const itemId of itemIds) {
        await itemApi.deleteItem(itemId);
      }
    },

    onMutate: async (itemIds) => {
      await queryClient.cancelQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      const previousQueries = queryClient.getQueriesData<Item[]>({
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });

      queryClient.setQueriesData<Item[]>(
        { 
          predicate: (query) => {
            const key = query.queryKey;
            return Array.isArray(key) && key[0] === 'items';
          }
        },
        (old = []) => old.filter((item) => !itemIds.includes(item.id))
      );

      return { previousQueries, itemIds };
    },

    onSuccess: (_data, itemIds) => {
      // Sincronizar com itemsStore
      itemIds.forEach(itemId => {
        removeItemFromStore(itemId);
      });
    },

    onError: (err, _variables, context) => {
      console.error('Failed batch delete:', err);
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },

    onSettled: () => {
      // Invalidar TODAS as queries de items
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && key[0] === 'items';
        }
      });
    },
  });
}

// ============================================
// Migration Hooks
// ============================================

export function useMigrateWorkspace() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (params: { workspaceId: string; workspacePath: string }) =>
      migrationApi.migrateFromFilesystem(params.workspaceId, params.workspacePath),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.all });
    },
  });
}

export function useMigrationStatus(workspaceId: string) {
  return useQuery({
    queryKey: ['migration', workspaceId],
    queryFn: () => migrationApi.getMigrationStatus(workspaceId),
    enabled: !!workspaceId,
  });
}
