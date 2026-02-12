// ============================================
// Hooks Index - Exporta todos os hooks
// SQLite as Source of Truth v3.0
// ============================================

// Items (CRUD + Optimistic UI)
export {
  useItems,
  useItem,
  useItemsByParent,
  useWorkspaceItems,
  useCreateItem,
  useUpdateItem,
  useDeleteItem,
  useMoveItem,
  useBatchUpdate,
  useBatchDelete,
  useMigrateWorkspace,
  useMigrationStatus,
  itemsKeys,
} from './useItems';

// Content (Editor)
export {
  useContent,
  useSaveContent,
  useContentWithAutosave,
  contentKeys,
} from './useContent';

// Search (FTS5)
export {
  useSearch,
  useDebouncedSearch,
  useLocalSearch,
  searchKeys,
} from './useSearch';

// Command Palette
export { useCommandPalette } from './useCommandPalette';

// Utilitários
export { useDebounce } from './useDebounce';
export { useClickOutside, useClickOutsideWithHandler } from './useClickOutside';

// Legacy hooks (serão removidos gradualmente)
export { useWorkspaces } from './useWorkspaces';

// Migration Manager
export { useMigrationManager } from './useMigrationManager';

// Re-export para compatibilidade
export type {
  UseQueryResult,
  UseMutationResult,
} from '@tanstack/react-query';
