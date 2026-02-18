import { useEffect, useCallback } from 'react';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import { useWorkspaceStore } from '../stores/workspaceStore';

// Tipos de eventos do backend
interface AppEvent {
  type: 'ItemUpdated' | 'ItemDeleted' | 'RefreshWorkspace' | 
        'FileCreated' | 'FileDeleted' | 'FileModified' | 'BatchUpdate';
  payload: {
    item?: any;
    id?: string;
    path?: string;
    workspaceId?: string;
    workspace_id?: string;
    parentPath?: string;
    fileName?: string;
    fullPath?: string;
    items?: any[];
    deleted_ids?: string[];
  };
}

/**
 * Hook para escutar eventos do sistema de arquivos do Rust
 * e invalidar cache do React Query automaticamente
 */
export function useFileSystemEvents() {
  const queryClient = useQueryClient();

  const handleEvent = useCallback((event: AppEvent) => {
    console.log('[useFileSystemEvents] Evento recebido:', event.type, event.payload);

    // Helper para obter workspaceId (pode vir como workspaceId ou workspace_id)
    const getWorkspaceId = () => event.payload.workspaceId || event.payload.workspace_id;

    switch (event.type) {
      case 'ItemUpdated':
      case 'FileModified': {
        const item = event.payload.item;
        const workspaceId = getWorkspaceId();
        
        if (workspaceId) {
          // Invalidar lista de arquivos do projeto
          const parentPath = event.payload.parentPath || 
                            (item?.parentId) || 
                            '';
          
          console.log(`[useFileSystemEvents] Invalidando queries para workspace ${workspaceId}, parentPath: ${parentPath}`);
          
          // Invalidar project-files (usado pelo ProjectTable/Kanban)
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.projectFiles(workspaceId, parentPath),
            exact: false 
          });
          
          // Invalidar estrutura do workspace (usado pela sidebar)
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.workspaceStructure(workspaceId),
            exact: false 
          });
          
          // Atualizar Zustand store (re-escanear estrutura)
          const { scanWorkspace } = useWorkspaceStore.getState();
          scanWorkspace(workspaceId).catch((err: Error) => {
            console.error(`[useFileSystemEvents] Erro ao re-escanear workspace:`, err);
          });
        }
        break;
      }

      case 'FileCreated': {
        const { workspaceId, parentPath, fileName } = event.payload;
        
        if (workspaceId) {
          console.log(`[useFileSystemEvents] Arquivo criado: ${fileName} em ${parentPath || 'raiz'}`);
          
          // Invalidar lista de arquivos
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.projectFiles(workspaceId, parentPath || ''),
            exact: false 
          });
          
          // Invalidar estrutura do workspace
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.workspaceStructure(workspaceId),
            exact: false 
          });
          
          // Atualizar Zustand store
          const { scanWorkspace } = useWorkspaceStore.getState();
          scanWorkspace(workspaceId).catch((err: Error) => {
            console.error(`[useFileSystemEvents] Erro ao re-escanear workspace:`, err);
          });
        }
        break;
      }

      case 'ItemDeleted':
      case 'FileDeleted': {
        const { id, workspaceId } = event.payload;
        const wsId = workspaceId || getWorkspaceId();
        
        if (wsId) {
          console.log(`[useFileSystemEvents] Arquivo deletado: ${id}`);
          
          // Invalidar todas as queries de arquivos deste workspace
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.projectFiles(wsId, ''),
            exact: false 
          });
          
          // Invalidar estrutura do workspace
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.workspaceStructure(wsId),
            exact: false 
          });
          
          // Atualizar Zustand store
          const { scanWorkspace } = useWorkspaceStore.getState();
          scanWorkspace(wsId).catch((err: Error) => {
            console.error(`[useFileSystemEvents] Erro ao re-escanear workspace:`, err);
          });
        }
        break;
      }

      case 'RefreshWorkspace': {
        const workspaceId = getWorkspaceId();
        
        if (workspaceId) {
          console.log(`[useFileSystemEvents] Refresh completo do workspace: ${workspaceId}`);
          
          // Invalidar tudo relacionado a este workspace
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.projectFiles(workspaceId, ''),
            exact: false 
          });
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.workspaceStructure(workspaceId),
            exact: false 
          });
          
          // Atualizar Zustand store
          const { scanWorkspace } = useWorkspaceStore.getState();
          scanWorkspace(workspaceId).catch((err: Error) => {
            console.error(`[useFileSystemEvents] Erro ao re-escanear workspace:`, err);
          });
        }
        break;
      }

      case 'BatchUpdate': {
        const { items, deleted_ids, workspace_id } = event.payload;
        const workspaceId = workspace_id || getWorkspaceId();
        
        if (workspaceId) {
          console.log(`[useFileSystemEvents] Batch update: ${items?.length || 0} items, ${deleted_ids?.length || 0} deletados`);
          
          // Invalidar todas as queries deste workspace
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.projectFiles(workspaceId, ''),
            exact: false 
          });
          queryClient.invalidateQueries({ 
            queryKey: queryKeys.workspaceStructure(workspaceId),
            exact: false 
          });
          
          // Atualizar Zustand store
          const { scanWorkspace } = useWorkspaceStore.getState();
          scanWorkspace(workspaceId).catch((err: Error) => {
            console.error(`[useFileSystemEvents] Erro ao re-escanear workspace:`, err);
          });
        }
        break;
      }

      default:
        console.warn('[useFileSystemEvents] Evento desconhecido:', event);
    }
  }, [queryClient]);

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;

    // Iniciar listener de eventos
    const setupListener = async () => {
      try {
        unlisten = await listen<AppEvent>('fs-change', (event) => {
          handleEvent(event.payload);
        });
        console.log('[useFileSystemEvents] Listener iniciado');
      } catch (error) {
        console.error('[useFileSystemEvents] Erro ao iniciar listener:', error);
      }
    };

    setupListener();

    // Cleanup
    return () => {
      if (unlisten) {
        unlisten();
        console.log('[useFileSystemEvents] Listener finalizado');
      }
    };
  }, [handleEvent]);
}

/**
 * Inicia watcher para um workspace
 */
export async function startWorkspaceWatcher(
  workspaceId: string, 
  workspacePath: string
): Promise<void> {
  try {
    await invoke('start_watching', {
      workspaceId,
      workspacePath,
    });
    console.log('[Watcher] Iniciado para workspace:', workspaceId);
  } catch (error) {
    console.error('[Watcher] Erro ao iniciar:', error);
    throw error;
  }
}

/**
 * Para watcher de um workspace
 */
export async function stopWorkspaceWatcher(workspaceId: string): Promise<void> {
  try {
    await invoke('stop_watching', {
      workspaceId,
    });
    console.log('[Watcher] Parado para workspace:', workspaceId);
  } catch (error) {
    console.error('[Watcher] Erro ao parar:', error);
    throw error;
  }
}
