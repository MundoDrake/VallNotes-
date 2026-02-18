import { QueryClient } from "@tanstack/react-query";

// ============================================
// Query Client Configurado
// SQLite as Source of Truth v3.0
// ============================================

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,      // 30 segundos
      gcTime: 5 * 60 * 1000,     // 5 minutos
      retry: 2,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

// ============================================
// Centralized Query Keys (Legacy - mantido para compatibilidade)
// ============================================

export const queryKeys = {
  // Items (novo sistema)
  items: {
    all: ['items'] as const,
    list: (filters?: Record<string, unknown>) => ['items', 'list', filters] as const,
    detail: (itemId: string) => ['items', 'detail', itemId] as const,
    byParent: (parentId: string | null) => ['items', 'byParent', parentId] as const,
    byWorkspace: (workspaceId: string) => ['items', 'byWorkspace', workspaceId] as const,
  },
  
  // Content
  content: {
    all: ['content'] as const,
    detail: (itemId: string) => ['content', itemId] as const,
  },
  
  // Search
  search: {
    all: ['search'] as const,
    query: (workspaceId: string, query: string) => ['search', workspaceId, query] as const,
  },
  
  // Legacy (serão removidos gradualmente)
  projectFiles: (workspaceId: string, parentPath: string) => 
    ['project-files', workspaceId, parentPath],
  folderConfig: (folderPath: string) => 
    ['folder-config', folderPath],
  note: (workspaceId: string, relativePath: string) => 
    ['note', workspaceId, relativePath],
  workspaces: () => ['workspaces'],
  workspaceStructure: (workspaceId: string) => 
    ['workspace-structure', workspaceId],
} as const;

// ============================================
// Helper para invalidação em massa
// ============================================

export function invalidateItemsQueries() {
  return queryClient.invalidateQueries({ 
    queryKey: queryKeys.items.all 
  });
}

export function invalidateContentQueries(itemId?: string) {
  if (itemId) {
    return queryClient.invalidateQueries({ 
      queryKey: queryKeys.content.detail(itemId) 
    });
  }
  return queryClient.invalidateQueries({ 
    queryKey: queryKeys.content.all 
  });
}

// ============================================
// Project Files Cache Invalidation Helpers
// ============================================

export function invalidateProjectFiles(workspaceId: string, parentPath: string) {
  return queryClient.invalidateQueries({
    queryKey: queryKeys.projectFiles(workspaceId, parentPath),
  });
}

export function invalidateAllProjectFiles() {
  return queryClient.invalidateQueries({
    queryKey: ['project-files'],
    exact: false,
  });
}

// ============================================
// Prefetch helpers (para navegação rápida)
// ============================================

export function prefetchItem(itemId: string, fetcher: () => Promise<unknown>) {
  return queryClient.prefetchQuery({
    queryKey: queryKeys.items.detail(itemId),
    queryFn: fetcher,
    staleTime: 60 * 1000, // 1 minuto
  });
}

export function prefetchContent(itemId: string, fetcher: () => Promise<unknown>) {
  return queryClient.prefetchQuery({
    queryKey: queryKeys.content.detail(itemId),
    queryFn: fetcher,
    staleTime: 60 * 1000,
  });
}
