// ============================================
// useItems Hook - TanStack Query + Optimistic UI
// SQLite as Source of Truth v3.0
// ============================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemApi, migrationApi } from '../services/api';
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
    staleTime: 30 * 1000,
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
    staleTime: 30 * 1000,
  });
}

export function useWorkspaceItems(workspaceId: string) {
  return useQuery({
    queryKey: itemsKeys.byWorkspace(workspaceId),
    queryFn: () => itemApi.getWorkspaceItems(workspaceId),
    enabled: !!workspaceId,
    staleTime: 30 * 1000,
  });
}

// ============================================
// Create Mutation
// ============================================

export function useCreateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: itemApi.createItem,
    
    onMutate: async (newItem) => {
      await queryClient.cancelQueries({ queryKey: itemsKeys.all });

      const previousItems = queryClient.getQueryData<Item[]>(itemsKeys.list());
      const previousByParent = newItem.parentId 
        ? queryClient.getQueryData<Item[]>(itemsKeys.byParent(newItem.parentId))
        : undefined;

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

      queryClient.setQueryData<Item[]>(itemsKeys.list(), (old = []) => [...old, tempItem]);

      if (newItem.parentId) {
        queryClient.setQueryData<Item[]>(itemsKeys.byParent(newItem.parentId), (old = []) => [...old, tempItem]);
      }

      return { previousItems, previousByParent, tempId: tempItem.id };
    },

    onError: (err, newItem, context) => {
      console.error('Failed to create item:', err);
      if (context?.previousItems) queryClient.setQueryData(itemsKeys.list(), context.previousItems);
      if (context?.previousByParent && newItem.parentId) {
        queryClient.setQueryData(itemsKeys.byParent(newItem.parentId), context.previousByParent);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.all });
    },
  });
}

// ============================================
// Update Mutation
// ============================================

export function useUpdateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, updates }: { itemId: ItemId; updates: ItemPropertyUpdate }) =>
      itemApi.updateItemProperties(itemId, updates),

    onMutate: async ({ itemId, updates }) => {
      await queryClient.cancelQueries({ queryKey: itemsKeys.all });

      const previousItem = queryClient.getQueryData<Item>(itemsKeys.detail(itemId));
      const previousItems = queryClient.getQueryData<Item[]>(itemsKeys.list());
      const previousByParent = previousItem?.parentId
        ? queryClient.getQueryData<Item[]>(itemsKeys.byParent(previousItem.parentId))
        : undefined;

      queryClient.setQueryData<Item>(itemsKeys.detail(itemId), (old) => {
        if (!old) return old;
        return { ...old, ...updates, updatedAt: Date.now() };
      });

      queryClient.setQueryData<Item[]>(itemsKeys.list(), (old = []) =>
        old.map((item) => item.id === itemId ? { ...item, ...updates, updatedAt: Date.now() } : item)
      );

      if (previousItem?.parentId) {
        queryClient.setQueryData<Item[]>(itemsKeys.byParent(previousItem.parentId), (old = []) =>
          old.map((item) => item.id === itemId ? { ...item, ...updates, updatedAt: Date.now() } : item)
        );
      }

      return { previousItem, previousItems, previousByParent };
    },

    onError: (err, { itemId }, context) => {
      console.error('Failed to update item:', err);
      if (context?.previousItem) queryClient.setQueryData(itemsKeys.detail(itemId), context.previousItem);
      if (context?.previousItems) queryClient.setQueryData(itemsKeys.list(), context.previousItems);
      if (context?.previousByParent && context.previousItem?.parentId) {
        queryClient.setQueryData(itemsKeys.byParent(context.previousItem.parentId), context.previousByParent);
      }
    },

    onSettled: (_data, _error, { itemId }) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.detail(itemId) });
      queryClient.invalidateQueries({ queryKey: itemsKeys.list() });
    },
  });
}

// ============================================
// Delete Mutation
// ============================================

export function useDeleteItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: itemApi.deleteItem,

    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: itemsKeys.all });

      const previousItems = queryClient.getQueryData<Item[]>(itemsKeys.list());
      const previousItem = queryClient.getQueryData<Item>(itemsKeys.detail(itemId));
      const previousByParent = previousItem?.parentId
        ? queryClient.getQueryData<Item[]>(itemsKeys.byParent(previousItem.parentId))
        : undefined;

      queryClient.setQueryData<Item[]>(itemsKeys.list(), (old = []) =>
        old.filter((item) => item.id !== itemId)
      );

      if (previousItem?.parentId) {
        queryClient.setQueryData<Item[]>(itemsKeys.byParent(previousItem.parentId), (old = []) =>
          old.filter((item) => item.id !== itemId)
        );
      }

      queryClient.setQueryData<Item>(itemsKeys.detail(itemId), undefined);

      return { previousItems, previousItem, previousByParent };
    },

    onError: (err, itemId, context) => {
      console.error('Failed to delete item:', err);
      if (context?.previousItems) queryClient.setQueryData(itemsKeys.list(), context.previousItems);
      if (context?.previousItem) queryClient.setQueryData(itemsKeys.detail(itemId), context.previousItem);
      if (context?.previousByParent && context.previousItem?.parentId) {
        queryClient.setQueryData(itemsKeys.byParent(context.previousItem.parentId), context.previousByParent);
      }
    },

    onSettled: (_data, _error, itemId) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.all });
      queryClient.removeQueries({ queryKey: itemsKeys.detail(itemId) });
    },
  });
}

// ============================================
// Move Mutation
// ============================================

export function useMoveItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, newParentId }: { itemId: ItemId; newParentId: ItemId | null }) =>
      itemApi.moveItem(itemId, newParentId),

    onMutate: async ({ itemId, newParentId }) => {
      await queryClient.cancelQueries({ queryKey: itemsKeys.all });

      const previousItem = queryClient.getQueryData<Item>(itemsKeys.detail(itemId));
      const previousItems = queryClient.getQueryData<Item[]>(itemsKeys.list());
      const oldParentId = previousItem?.parentId;
      const previousByOldParent = oldParentId
        ? queryClient.getQueryData<Item[]>(itemsKeys.byParent(oldParentId))
        : undefined;
      const previousByNewParent = newParentId
        ? queryClient.getQueryData<Item[]>(itemsKeys.byParent(newParentId))
        : undefined;

      queryClient.setQueryData<Item>(itemsKeys.detail(itemId), (old) => {
        if (!old) return old;
        return { ...old, parentId: newParentId, updatedAt: Date.now() };
      });

      queryClient.setQueryData<Item[]>(itemsKeys.list(), (old = []) =>
        old.map((item) => item.id === itemId ? { ...item, parentId: newParentId, updatedAt: Date.now() } : item)
      );

      if (oldParentId) {
        queryClient.setQueryData<Item[]>(itemsKeys.byParent(oldParentId), (old = []) =>
          old.filter((item) => item.id !== itemId)
        );
      }

      if (newParentId && previousItem) {
        queryClient.setQueryData<Item[]>(itemsKeys.byParent(newParentId), (old = []) => [
          ...old,
          { ...previousItem, parentId: newParentId, updatedAt: Date.now() }
        ]);
      }

      return { previousItem, previousItems, previousByOldParent, previousByNewParent, oldParentId };
    },

    onError: (err, { itemId }, context) => {
      console.error('Failed to move item:', err);
      if (context?.previousItem) queryClient.setQueryData(itemsKeys.detail(itemId), context.previousItem);
      if (context?.previousItems) queryClient.setQueryData(itemsKeys.list(), context.previousItems);
      if (context?.previousByOldParent && context.oldParentId) {
        queryClient.setQueryData(itemsKeys.byParent(context.oldParentId), context.previousByOldParent);
      }
    },

    onSettled: (_data, _error, { newParentId }) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.all });
      if (newParentId) queryClient.invalidateQueries({ queryKey: itemsKeys.byParent(newParentId) });
    },
  });
}

// ============================================
// Batch Update Mutation
// ============================================

export function useBatchUpdate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ itemIds, updates }: { itemIds: ItemId[]; updates: ItemPropertyUpdate }) => {
      for (const itemId of itemIds) {
        await itemApi.updateItemProperties(itemId, updates);
      }
    },

    onMutate: async ({ itemIds, updates }) => {
      await queryClient.cancelQueries({ queryKey: itemsKeys.all });
      const previousItems = queryClient.getQueryData<Item[]>(itemsKeys.list());

      queryClient.setQueryData<Item[]>(itemsKeys.list(), (old = []) =>
        old.map((item) => itemIds.includes(item.id) ? { ...item, ...updates, updatedAt: Date.now() } : item)
      );

      return { previousItems };
    },

    onError: (err, _variables, context) => {
      console.error('Failed batch update:', err);
      if (context?.previousItems) queryClient.setQueryData(itemsKeys.list(), context.previousItems);
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.all });
    },
  });
}

// ============================================
// Batch Delete Mutation
// ============================================

export function useBatchDelete() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemIds: ItemId[]) => {
      for (const itemId of itemIds) {
        await itemApi.deleteItem(itemId);
      }
    },

    onMutate: async (itemIds) => {
      await queryClient.cancelQueries({ queryKey: itemsKeys.all });
      const previousItems = queryClient.getQueryData<Item[]>(itemsKeys.list());

      queryClient.setQueryData<Item[]>(itemsKeys.list(), (old = []) =>
        old.filter((item) => !itemIds.includes(item.id))
      );

      return { previousItems };
    },

    onError: (err, _variables, context) => {
      console.error('Failed batch delete:', err);
      if (context?.previousItems) queryClient.setQueryData(itemsKeys.list(), context.previousItems);
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.all });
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
