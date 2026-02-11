// Novos tipos baseados em IDs (UUID v7)
// Arquitetura: SQLite as Source of Truth

export type ItemId = string; // UUID v7

export type ItemType = 'folder' | 'file' | 'database';

export interface Item {
  id: ItemId;
  workspaceId: string;
  path: string;           // Caminho relativo ao workspace
  type: ItemType;
  title: string;
  properties: Record<string, unknown>;
  contentHash?: string;
  createdAt: number;      // Unix timestamp (ms)
  updatedAt: number;      // Unix timestamp (ms)
  parentId: ItemId | null;
}

// Estrutura normalizada para Zustand
export interface ItemsState {
  byId: Record<ItemId, Item>;
  allIds: ItemId[];
  rootIds: ItemId[];
  childrenByParent: Record<ItemId, ItemId[]>;
}

// Para navegação
export interface ItemPath {
  id: ItemId;
  title: string;
}

// Relações (backlinks)
export interface Relation {
  sourceId: ItemId;
  targetId: ItemId;
  relationType: 'mention' | 'backlink' | 'parent';
  createdAt: number;
}

// Status de migração
export interface MigrationResult {
  totalFiles: number;
  migrated: number;
  alreadyHadId: number;
  failed: number;
  durationMs: number;
}

// Informações de conflito
export interface ConflictInfo {
  itemId: ItemId;
  itemTitle: string;
  dbUpdatedAt: number;
  fsUpdatedAt: number;
  dbContentHash: string;
  fsContentHash: string;
}

// Backup
export interface BackupManifest {
  timestamp: string;
  version: string;
  dbBackupPath: string;
  filesBackupPath: string;
  workspacePaths: string[];
}
