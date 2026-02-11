import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import { getFilesByParentPath } from '../services/database';
import { updateNoteProperty } from '../services/workspaceFs';
import type { Workspace, FileCacheEntry } from '../types';

// ============================================
// QUERY HOOKS
// ============================================

/**
 * Hook para buscar arquivos de um projeto/pasta
 */
export function useProjectFiles(workspaceId: string, parentPath: string) {
  return useQuery({
    queryKey: queryKeys.projectFiles(workspaceId, parentPath),
    queryFn: async () => {
      try {
        const result = await getFilesByParentPath(workspaceId, parentPath);
        return result;
      } catch (error) {
        console.error('[useProjectFiles] Erro ao carregar arquivos:', error);
        throw error;
      }
    },
    staleTime: 10000, // 10 segundos - reduzido para mais reatividade
    gcTime: 5 * 60 * 1000, // 5 minutos
    retry: 2,
    refetchOnWindowFocus: true, // Recarrega quando a janela ganha foco
  });
}

// ============================================
// MUTATION HOOKS
// ============================================

interface UpdatePropertyParams {
  workspace: Workspace;
  relativePath: string;
  propertyId: string;
  value: string | string[] | null;
}

/**
 * Hook para atualizar uma propriedade de nota
 * Com atualização otimista (UI muda instantaneamente)
 */
export function useUpdateNoteProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workspace, relativePath, propertyId, value }: UpdatePropertyParams) => {
      return updateNoteProperty(workspace, relativePath, propertyId, value);
    },
    
    // Atualização otimista
    onMutate: async ({ workspace, relativePath, propertyId, value }) => {
      // Extrai parentPath do relativePath
      const pathParts = relativePath.split('/');
      pathParts.pop(); // Remove nome do arquivo
      const parentPath = pathParts.join('/') || '';

      // Cancela queries pendentes
      await queryClient.cancelQueries({
        queryKey: queryKeys.projectFiles(workspace.id, parentPath),
      });

      // Snapshot do estado anterior
      const previousFiles = queryClient.getQueryData<FileCacheEntry[]>(
        queryKeys.projectFiles(workspace.id, parentPath)
      );

      // Atualização otimista do cache
      queryClient.setQueryData<FileCacheEntry[]>(
        queryKeys.projectFiles(workspace.id, parentPath),
        (old) => {
          if (!old) return old;
          
          return old.map((file) => {
            // Encontra o arquivo pelo caminho completo
            const fileRelativePath = file.id.replace(workspace.path, '').replace(/^[/\\]/, '');
            if (fileRelativePath === relativePath) {
              return {
                ...file,
                [propertyId]: value as string,
                updatedAt: new Date().toISOString(),
              };
            }
            return file;
          });
        }
      );

      return { previousFiles, parentPath };
    },
    
    // Rollback em caso de erro
    onError: (_err, variables, context) => {
      if (context?.previousFiles) {
        queryClient.setQueryData(
          queryKeys.projectFiles(variables.workspace.id, context.parentPath),
          context.previousFiles
        );
      }
    },
    
    // Invalida queries após sucesso ou erro
    onSettled: (_data, _error, variables, context) => {
      if (context?.parentPath) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.projectFiles(variables.workspace.id, context.parentPath),
        });
      }
    },
  });
}

/**
 * Hook para mover nota entre status (Kanban drag & drop)
 */
export function useMoveNoteStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      workspace,
      relativePath,
      newStatus,
    }: {
      workspace: Workspace;
      relativePath: string;
      newStatus: string;
      parentPath: string;
    }) => {
      return updateNoteProperty(workspace, relativePath, 'status', newStatus);
    },
    
    onMutate: async ({ workspace, relativePath, newStatus, parentPath }) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.projectFiles(workspace.id, parentPath),
      });

      const previousFiles = queryClient.getQueryData<FileCacheEntry[]>(
        queryKeys.projectFiles(workspace.id, parentPath)
      );

      queryClient.setQueryData<FileCacheEntry[]>(
        queryKeys.projectFiles(workspace.id, parentPath),
        (old) => {
          if (!old) return old;
          return old.map((file) => {
            const fileRelativePath = file.id.replace(workspace.path, '').replace(/^[/\\]/, '');
            if (fileRelativePath === relativePath) {
              return { ...file, status: newStatus };
            }
            return file;
          });
        }
      );

      return { previousFiles };
    },
    
    onError: (_err, variables, context) => {
      if (context?.previousFiles) {
        queryClient.setQueryData(
          queryKeys.projectFiles(variables.workspace.id, variables.parentPath),
          context.previousFiles
        );
      }
    },
    
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.projectFiles(variables.workspace.id, variables.parentPath),
      });
    },
  });
}
