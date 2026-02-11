import { useEffect, useCallback } from 'react';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { useQueryClient } from '@tanstack/react-query';
import type { Item } from '../types/item';

// Tipos de eventos do backend
interface AppEvent {
  type: 'ItemUpdated' | 'ItemDeleted' | 'RefreshWorkspace' | 'BatchUpdate';
  payload: {
    item?: Item;
    id?: string;
    path?: string;
    workspace_id?: string;
    items?: Item[];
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

    switch (event.type) {
      case 'ItemUpdated': {
        const item = event.payload.item;
        if (item) {
          // Atualizar cache do item específico
          queryClient.setQueryData(['item', item.id], item);
          
          // Invalidar lista de items do parent
          if (item.parentId) {
            queryClient.invalidateQueries({ 
              queryKey: ['items', item.parentId],
              exact: false 
            });
          } else {
            // Item na raiz
            queryClient.invalidateQueries({ 
              queryKey: ['items', null],
              exact: false 
            });
          }
          
          // Invalidar workspace items
          queryClient.invalidateQueries({ 
            queryKey: ['workspace-items', item.workspaceId],
            exact: false 
          });
        }
        break;
      }

      case 'ItemDeleted': {
        const { id } = event.payload;
        if (id) {
          // Remover do cache
          queryClient.removeQueries({ queryKey: ['item', id] });
          
          // Invalidar todas as queries de items
          queryClient.invalidateQueries({ 
            queryKey: ['items'],
            exact: false 
          });
        }
        break;
      }

      case 'RefreshWorkspace': {
        const { workspace_id } = event.payload;
        if (workspace_id) {
          // Invalidar tudo relacionado a este workspace
          queryClient.invalidateQueries({ 
            queryKey: ['workspace-items', workspace_id],
            exact: false 
          });
          queryClient.invalidateQueries({ 
            queryKey: ['items'],
            exact: false 
          });
        }
        break;
      }

      case 'BatchUpdate': {
        const { items, deleted_ids } = event.payload;
        
        // Atualizar items modificados
        if (items && items.length > 0) {
          items.forEach(item => {
            queryClient.setQueryData(['item', item.id], item);
          });
        }
        
        // Remover items deletados
        if (deleted_ids && deleted_ids.length > 0) {
          deleted_ids.forEach(id => {
            queryClient.removeQueries({ queryKey: ['item', id] });
          });
        }
        
        // Invalidar todas as listas
        queryClient.invalidateQueries({ 
          queryKey: ['items'],
          exact: false 
        });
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
