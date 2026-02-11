import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';
import type { Item, ItemId, MigrationResult, BackupManifest } from '../types/item';

// Query Keys
const itemsKeys = {
  all: ['items'] as const,
  list: (workspaceId: string) => [...itemsKeys.all, 'list', workspaceId] as const,
  detail: (id: ItemId) => [...itemsKeys.all, 'detail', id] as const,
  children: (parentId: ItemId | null) => [...itemsKeys.all, 'children', parentId] as const,
};

// Hook: Buscar item por ID
export function useItem(itemId: ItemId | null) {
  return useQuery({
    queryKey: itemsKeys.detail(itemId || ''),
    queryFn: async () => {
      if (!itemId) return null;
      return invoke<Item>('get_item', { itemId });
    },
    enabled: !!itemId,
  });
}

// Hook: Buscar filhos por parent_id
export function useItemsByParent(parentId: ItemId | null) {
  return useQuery({
    queryKey: itemsKeys.children(parentId),
    queryFn: async () => {
      return invoke<Item[]>('get_items_by_parent', { parentId });
    },
  });
}

// Hook: Buscar todos os itens do workspace
export function useWorkspaceItems(workspaceId: string) {
  return useQuery({
    queryKey: itemsKeys.list(workspaceId),
    queryFn: async () => {
      return invoke<Item[]>('get_workspace_items', { workspaceId });
    },
  });
}

// Mutation: Criar item
export function useCreateItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: {
      workspaceId: string;
      workspacePath: string;
      parentId: ItemId | null;
      name: string;
      type: 'folder' | 'file' | 'database';
      content?: Record<string, unknown>;
    }) => {
      return invoke<Item>('create_item', params);
    },
    onSuccess: (newItem, variables) => {
      // Invalidar cache do pai
      queryClient.invalidateQueries({
        queryKey: itemsKeys.children(variables.parentId),
      });
      // Adicionar ao cache do item
      queryClient.setQueryData(itemsKeys.detail(newItem.id), newItem);
    },
  });
}

// Mutation: Atualizar propriedade
export function useUpdateItemProperty() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: {
      itemId: ItemId;
      propertyName: string;
      value: unknown;
      workspacePath: string;
    }) => {
      return invoke<Item>('update_item_property', params);
    },
    onSuccess: (updatedItem) => {
      queryClient.setQueryData(itemsKeys.detail(updatedItem.id), updatedItem);
      // Invalidar listas que podem conter este item
      queryClient.invalidateQueries({
        queryKey: itemsKeys.children(updatedItem.parentId),
      });
    },
  });
}

// Mutation: Mover item
export function useMoveItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: {
      itemId: ItemId;
      newParentId: ItemId | null;
      newPath: string;
      workspacePath: string;
    }) => {
      return invoke<Item>('move_item', params);
    },
    onSuccess: (movedItem, variables) => {
      queryClient.invalidateQueries({
        queryKey: itemsKeys.children(variables.newParentId),
      });
      queryClient.setQueryData(itemsKeys.detail(movedItem.id), movedItem);
    },
  });
}

// Mutation: Deletar item
export function useDeleteItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: {
      itemId: ItemId;
      workspacePath: string;
    }) => {
      return invoke<void>('delete_item', params);
    },
    onSuccess: (_, variables) => {
      queryClient.removeQueries({
        queryKey: itemsKeys.detail(variables.itemId),
      });
      // Invalidar todas as listas (pode estar em várias)
      queryClient.invalidateQueries({
        queryKey: itemsKeys.all,
      });
    },
  });
}

// Hook: Migração de workspace
export function useMigrateWorkspace() {
  return useMutation({
    mutationFn: async (params: {
      workspaceId: string;
      workspacePath: string;
    }) => {
      return invoke<MigrationResult>('scan_and_index_workspace', params);
    },
  });
}

// Backup hooks
export function useCreateBackup() {
  return useMutation({
    mutationFn: async (workspacePaths: string[]) => {
      return invoke<BackupManifest>('create_backup', { workspacePaths });
    },
  });
}

export function useRestoreBackup() {
  return useMutation({
    mutationFn: async (timestamp: string) => {
      return invoke<void>('restore_backup', { timestamp });
    },
  });
}

export function useListBackups() {
  return useQuery({
    queryKey: ['backups'],
    queryFn: async () => {
      return invoke<BackupManifest[]>('list_backups');
    },
  });
}
