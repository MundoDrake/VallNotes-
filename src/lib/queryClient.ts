import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000, // 30 segundos
      gcTime: 5 * 60 * 1000, // 5 minutos
      retry: 2,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Centralized query keys
export const queryKeys = {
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