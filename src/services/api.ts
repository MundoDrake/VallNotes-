// ============================================
// API Layer - Comunicação com Tauri Backend
// SQLite as Source of Truth v3.0
// ============================================

import { invoke } from '@tauri-apps/api/core';
import type {
  Item,
  ItemId,
  CreateItemDto,
  ItemPropertyUpdate,
  ItemFilters,
  ItemWithContent,
  Relation,
  CreateRelationDto,
  SearchQueryDto,
  Workspace,
  MigrationResult,
  MigrationStatus,
  ExportResult,
} from '../types';

// ============================================
// Item API
// ============================================

export const itemApi = {
  // Create
  createItem: async (dto: CreateItemDto): Promise<Item> => {
    return invoke<Item>('create_item', { dto });
  },

  // Read
  getItem: async (itemId: ItemId): Promise<Item | null> => {
    return invoke<Item | null>('get_item', { itemId });
  },

  getItemWithContent: async (itemId: ItemId): Promise<ItemWithContent | null> => {
    return invoke<ItemWithContent | null>('get_item_with_content', { itemId });
  },

  getItems: async (filters: ItemFilters): Promise<Item[]> => {
    return invoke<Item[]>('get_items', { filters });
  },

  getItemsByParent: async (parentId: ItemId | null): Promise<Item[]> => {
    return invoke<Item[]>('get_items_by_parent', { parentId });
  },

  // Retorna itens do workspace
  // Backend agora envia parent_id como String (vazia para null)
  getWorkspaceItems: async (workspaceId: string): Promise<Item[]> => {
    // Usamos any porque o tipo retornado é ItemDto, não Item
    const dtos = await invoke<any[]>('get_workspace_items', { workspaceId });

    // Converte DTO para Item (parent_id string -> parentId null | string)
    return dtos.map(dto => ({
      ...dto,
      parentId: (dto.parent_id === '' || dto.parent_id === 'null') ? null : dto.parent_id,
      // Remove o campo parent_id duplicado se existir
      parent_id: undefined
    } as Item));
  },

  // Update
  updateItem: async (item: Item): Promise<Item> => {
    return invoke<Item>('update_item', { item });
  },

  updateItemProperties: async (
    itemId: ItemId,
    updates: ItemPropertyUpdate
  ): Promise<Item> => {
    return invoke<Item>('update_item_properties', { itemId, updates });
  },

  // Delete
  deleteItem: async (itemId: ItemId): Promise<void> => {
    return invoke('delete_item', { itemId });
  },

  batchDeleteItems: async (itemIds: ItemId[]): Promise<void> => {
    return invoke('batch_delete_items', { itemIds });
  },

  // Move
  moveItem: async (
    itemId: ItemId,
    newParentId: ItemId | null
  ): Promise<Item> => {
    return invoke<Item>('move_item', { itemId, newParentId });
  },
};

// ============================================
// Content API
// ============================================

export const contentApi = {
  saveContent: async (itemId: ItemId, content: unknown): Promise<void> => {
    return invoke('save_content', { itemId, content });
  },

  loadContent: async (itemId: ItemId): Promise<unknown | null> => {
    return invoke<unknown | null>('load_content', { itemId });
  },
};

// ============================================
// Search API
// ============================================

export const searchApi = {
  searchItems: async (dto: SearchQueryDto): Promise<Item[]> => {
    return invoke<Item[]>('search_items', {
      workspaceId: dto.workspaceId,
      query: dto.query,
      limit: dto.limit
    });
  },
};

// ============================================
// Relation API
// ============================================

export const relationApi = {
  createRelation: async (dto: CreateRelationDto): Promise<void> => {
    return invoke('create_relation', {
      sourceId: dto.sourceId,
      targetId: dto.targetId,
      relationType: dto.relationType
    });
  },

  getBacklinks: async (itemId: ItemId): Promise<Relation[]> => {
    return invoke<Relation[]>('get_backlinks', { itemId });
  },

  deleteRelation: async (
    sourceId: ItemId,
    targetId: ItemId,
    relationType: string
  ): Promise<void> => {
    return invoke('delete_relation', { sourceId, targetId, relationType });
  },
};

// ============================================
// Workspace API
// ============================================

export const workspaceApi = {
  getWorkspaces: async (): Promise<Workspace[]> => {
    return invoke<Workspace[]>('get_workspaces');
  },

  createWorkspace: async (workspace: Workspace): Promise<void> => {
    return invoke('create_workspace', { workspace });
  },

  renameWorkspace: async (id: string, newName: string): Promise<void> => {
    return invoke('rename_workspace', { id, newName });
  },

  deleteWorkspace: async (id: string): Promise<void> => {
    return invoke('delete_workspace', { id });
  },

  updateWorkspaceOrder: async (id: string, order: number): Promise<void> => {
    return invoke('update_workspace_order', { id, order });
  },
};

// ============================================
// Migration API
// ============================================

export const migrationApi = {
  migrateFromFilesystem: async (
    workspaceId: string,
    workspacePath: string
  ): Promise<MigrationResult> => {
    return invoke<MigrationResult>('migrate_from_filesystem', {
      workspaceId,
      workspacePath
    });
  },

  getMigrationStatus: async (workspaceId: string): Promise<MigrationStatus | null> => {
    return invoke<MigrationStatus | null>('get_migration_status', { workspaceId });
  },
};

// ============================================
// Export API
// ============================================

export const exportApi = {
  exportWorkspace: async (
    workspaceId: string,
    exportPath: string
  ): Promise<ExportResult> => {
    return invoke<ExportResult>('export_workspace', { workspaceId, exportPath });
  },
};

// ============================================
// Watcher API (desativado no modo SQLite-only)
// ============================================

export const watcherApi = {
  startWatching: async (workspaceId: string, workspacePath: string): Promise<void> => {
    return invoke('start_watching', { workspaceId, workspacePath });
  },

  stopWatching: async (workspaceId: string): Promise<void> => {
    return invoke('stop_watching', { workspaceId });
  },
};

// ============================================
// Backup API
// ============================================

export const backupApi = {
  createBackup: async (workspacePaths: string[]): Promise<unknown> => {
    return invoke('create_backup', { workspacePaths });
  },

  restoreBackup: async (timestamp: string): Promise<void> => {
    return invoke('restore_backup', { timestamp });
  },

  listBackups: async (): Promise<unknown[]> => {
    return invoke<unknown[]>('list_backups');
  },

  deleteBackup: async (timestamp: string): Promise<void> => {
    return invoke('delete_backup', { timestamp });
  },
};

// ============================================
// Scan API
// ============================================

export const scanApi = {
  scanWorkspace: async (workspaceId: string): Promise<void> => {
    return invoke('scan_workspace', { workspaceId });
  },
};
