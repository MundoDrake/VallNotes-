// ============================================
// Types - Espelhando os tipos do Rust
// SQLite as Source of Truth v3.0
// ============================================

export type ItemId = string; // UUID v7

export type ItemType = 'folder' | 'file' | 'database' | 'task';

export type ItemStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'review'
  | 'done'
  | 'canceled'
  | 'archived';

export type RelationType =
  | 'mention'
  | 'blocks'
  | 'blocked_by'
  | 'relates_to'
  | 'parent'
  | 'child';

// ============================================
// Core Models
// ============================================

export interface Item {
  id: ItemId;
  workspaceId: string;
  parentId: ItemId | null;
  type: ItemType;
  title: string | null;
  status: ItemStatus | null;
  priority: number | null; // 1-5 (1=Lowest, 5=Urgent)
  dueDate: number | null;  // Unix timestamp (ms)
  properties: Record<string, unknown>;
  createdAt: number;       // Unix timestamp (ms)
  updatedAt: number;       // Unix timestamp (ms)
}

export interface ItemContent {
  itemId: ItemId;
  content: unknown;        // JSON do BlockNote/TipTap
  updatedAt: number;
}

export interface Relation {
  sourceId: ItemId;
  targetId: ItemId;
  relationType: RelationType;
  createdAt: number;
}

export interface Workspace {
  id: string;
  name: string;
  path: string;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// DTOs (Data Transfer Objects)
// ============================================

export interface CreateItemDto {
  workspaceId: string;
  parentId?: ItemId | null;
  title: string;
  itemType: ItemType;
  status?: ItemStatus;
  priority?: number;
  dueDate?: number;
  properties?: Record<string, unknown>;
  content?: unknown; // JSON do editor
}

export interface ItemPropertyUpdate {
  title?: string;
  status?: ItemStatus | null;
  priority?: number | null;
  dueDate?: number | null;
  properties?: Record<string, unknown>;
  parentId?: ItemId | null;
}

export interface ItemFilters {
  workspaceId?: string;
  parentId?: ItemId | null;
  rootOnly?: boolean;
  itemTypes?: ItemType[];
  status?: ItemStatus;
  priority?: number;
  dueBefore?: number;
  dueAfter?: number;
  sortBy?: string;
  sortDesc?: boolean;
  limit?: number;
}

export interface SaveContentDto {
  itemId: ItemId;
  content: unknown;
}

export interface CreateRelationDto {
  sourceId: ItemId;
  targetId: ItemId;
  relationType: RelationType;
}

export interface SearchQueryDto {
  workspaceId: string;
  query: string;
  limit?: number;
}

export interface BatchOperationDto {
  itemIds: ItemId[];
  updates?: ItemPropertyUpdate;
}

// ============================================
// Migration & Export
// ============================================

export interface MigrationStatus {
  workspaceId: string;
  migratedAt: number;
  totalItems: number;
  status: 'pending' | 'migrating' | 'completed' | 'failed';
}

export interface MigrationResult {
  totalFiles: number;
  migrated: number;
  failed: number;
  backupPath: string;
  durationMs: number;
}

export interface ExportResult {
  workspaceId: string;
  exportedItems: number;
  exportPath: string;
  durationMs: number;
}

// ============================================
// Response Models
// ============================================

export interface PaginatedItems {
  items: Item[];
  total: number;
  page: number;
  perPage: number;
}

export interface ItemWithRelations {
  item: Item;
  relations: Relation[];
  backlinks: Relation[];
}

export interface ItemWithContent {
  item: Item;
  content: unknown | null;
}

export interface SearchResult {
  items: Item[];
  query: string;
  total: number;
}

// ============================================
// State Management (Zustand)
// ============================================

export interface ItemsState {
  byId: Record<ItemId, Item>;
  allIds: ItemId[];
  rootIds: ItemId[];
  childrenByParent: Record<ItemId, ItemId[]>;
}

export interface ItemPath {
  id: ItemId;
  title: string;
}

// ============================================
// Legacy Types (para compatibilidade durante migração)
// ============================================

export interface ConflictInfo {
  itemId: ItemId;
  itemTitle: string;
  dbUpdatedAt: number;
  fsUpdatedAt: number;
  dbContentHash: string;
  fsContentHash: string;
}

export interface BackupManifest {
  timestamp: string;
  version: string;
  dbBackupPath: string;
  filesBackupPath: string;
  workspacePaths: string[];
}

// ============================================
// Property Definitions (Notion-style)
// ============================================

export type PropertyType = 'select' | 'multi_select' | 'date' | 'number' | 'text' | 'relation';

export interface PropertyOption {
  value: string;
  label: string;
  color?: string;
  icon?: string;
}

export interface PropertyDefinition {
  id: string;
  name: string;
  type: PropertyType;
  options?: PropertyOption[];
  defaultValue?: string | string[] | number | null;
}

export interface PropertyValue {
  propertyId: string;
  value: string | string[] | number | boolean | null;
}

// ============================================
// View Settings
// ============================================

export type ViewType = 'table' | 'kanban' | 'list' | 'timeline' | 'calendar' | 'gallery';

export interface ViewSettings {
  defaultView?: ViewType;
  collapsedColumns?: string[];
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  filters?: ItemFilters;
}

export interface FolderConfig {
  properties: PropertyDefinition[];
  viewSettings?: ViewSettings;
  version?: string;
}

// ============================================
// VALLNOTES CONFIG (NOVO SISTEMA - FASE 1)
// ============================================

export type VallNotesType = 'folder' | 'project';

// Tipos de filtros compostos
export type FilterOperator = 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'gt' | 'gte' | 'lt' | 'lte' | 'is_empty' | 'is_not_empty';

export interface FilterCondition {
  id: string;
  property: string;
  operator: FilterOperator;
  value?: string | string[] | number | boolean | null;
}

export type FilterGroupOperator = 'AND' | 'OR';

export interface FilterGroup {
  operator: FilterGroupOperator;
  conditions: FilterCondition[];
}

// Module (agrupamento temático many-to-many)
export interface VallNotesModule {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status?: 'planned' | 'in_progress' | 'completed';
}

// Cycle (agrupamento temporal - sprints)
export interface VallNotesCycle {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status?: 'planned' | 'active' | 'completed';
}

export interface VallNotesView {
  id: string;
  name: string;
  layout: 'list' | 'board' | 'table' | 'calendar' | 'explorer';
  groupBy?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  filters?: FilterGroup;
  visibleProperties?: string[];
}

export interface VallNotesProperty {
  id: string;
  name: string;
  type: 'select' | 'multi_select' | 'text' | 'number' | 'date' | 'checkbox' | 'url';
  options?: Array<{
    value: string;
    label: string;
    color?: string;
    icon?: string;
  }>;
  defaultValue?: string | string[] | number | boolean;
}

export interface VallNotesConfig {
  version: string;
  type: VallNotesType;
  name: string;
  icon?: string;
  description?: string;
  defaultView?: 'list' | 'board' | 'table' | 'calendar' | 'explorer';

  // Apenas para type: 'project'
  properties?: VallNotesProperty[];
  views?: VallNotesView[];

  // Agrupamento lateral (Plane-style)
  modules?: VallNotesModule[];
  cycles?: VallNotesCycle[];

  // Metadata
  createdAt?: string;
  updatedAt?: string;
}
