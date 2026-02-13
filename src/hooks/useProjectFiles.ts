import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import { readDir, exists } from '@tauri-apps/plugin-fs';
import { join } from '@tauri-apps/api/path';
import { updateNoteProperty } from '../services/workspaceFs';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { parseNoteContent } from '../services/frontmatter';
import type { Workspace, FileCacheEntry } from '../types';

// ============================================
// HELPERS
// ============================================

/**
 * Busca arquivos por parent_path (para Data Views)
 * Lê diretamente do sistema de arquivos (suporta .md com frontmatter e .json legado)
 */
async function getFilesByParentPath(
  workspace: Workspace,
  parentPath: string | null
): Promise<FileCacheEntry[]> {
  try {
    const { readTextFile } = await import('@tauri-apps/plugin-fs');
    const targetPath = parentPath
      ? await join(workspace.path, parentPath)
      : workspace.path;

    console.log("[useProjectFiles] Scanning path:", targetPath);

    if (!(await exists(targetPath))) {
      console.warn("[useProjectFiles] Path does not exist:", targetPath);
      return [];
    }

    const entries = await readDir(targetPath);
    const files: FileCacheEntry[] = [];

    for (const entry of entries) {
      if (entry.isDirectory) {
        continue;
      }

      // Suporta tanto .md (novo) quanto .json (legado)
      const isMd = entry.name.endsWith(".md");
      const isJson = entry.name.endsWith(".json");
      
      if (!isMd && !isJson) {
        continue;
      }

      const filePath = await join(targetPath, entry.name);

      try {
        const content = await readTextFile(filePath);
        
        if (isMd) {
          // Parse frontmatter de arquivo Markdown
          const { frontmatter } = parseNoteContent(content);
          
          files.push({
            id: filePath,
            workspaceId: workspace.id,
            parentPath: parentPath,
            name: entry.name,
            type: "file",
            title: frontmatter.title || entry.name.replace(".md", ""),
            updatedAt: frontmatter.updated || new Date().toISOString(),
            cachedAt: new Date().toISOString(),
            status: frontmatter.status || null,
            priority: frontmatter.priority || null,
            dueDate: frontmatter.due || null,
            propertiesJson: JSON.stringify(frontmatter),
          });
        } else {
          // Legado: arquivo .json
          const data = JSON.parse(content);
          const properties = data.properties || [];
          const statusProp = properties.find((p: any) => p.propertyId === "status");
          const priorityProp = properties.find((p: any) => p.propertyId === "priority");
          const dueDateProp = properties.find((p: any) => p.propertyId === "due_date");

          files.push({
            id: filePath,
            workspaceId: workspace.id,
            parentPath: parentPath,
            name: entry.name,
            type: "file",
            title: data.title || entry.name.replace(".json", ""),
            updatedAt: data.updatedAt || new Date().toISOString(),
            cachedAt: new Date().toISOString(),
            status: statusProp?.value || null,
            priority: priorityProp?.value || null,
            dueDate: dueDateProp?.value || null,
            propertiesJson: JSON.stringify(properties),
          });
        }
      } catch (err) {
        console.warn("[useProjectFiles] Erro ao ler arquivo:", filePath, err);
      }
    }

    files.sort((a, b) => a.name.localeCompare(b.name));
    return files;
  } catch (error) {
    console.error("[useProjectFiles] Erro em getFilesByParentPath:", error);
    return [];
  }
}

// ============================================
// QUERY HOOKS
// ============================================

/**
 * Hook para buscar arquivos de um projeto/pasta
 */
export function useProjectFiles(workspaceId: string, parentPath: string) {
  const workspace = useWorkspaceStore.getState().workspaces.find((w: Workspace) => w.id === workspaceId);

  return useQuery({
    queryKey: queryKeys.projectFiles(workspaceId, parentPath),
    queryFn: async () => {
      if (!workspace) throw new Error('Workspace não encontrado');
      try {
        const result = await getFilesByParentPath(workspace, parentPath);
        return result;
      } catch (error) {
        console.error('[useProjectFiles] Erro ao carregar arquivos:', error);
        throw error;
      }
    },
    enabled: !!workspace,
    staleTime: 5 * 60 * 1000, // 5 minutos - reduz I/O de disco
    gcTime: 10 * 60 * 1000, // 10 minutos
    retry: 2,
    refetchOnWindowFocus: false, // Evita recarregar ao trocar de aba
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

    onMutate: async ({ workspace, relativePath, propertyId, value }) => {
      const pathParts = relativePath.split('/');
      pathParts.pop();
      const parentPath = pathParts.join('/') || '';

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

    onError: (_err, variables, context) => {
      if (context?.previousFiles) {
        queryClient.setQueryData(
          queryKeys.projectFiles(variables.workspace.id, context.parentPath),
          context.previousFiles
        );
      }
    },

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
