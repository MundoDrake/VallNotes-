import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Workspace, FileSystemNode } from "../types";
import {
  initializeWorkspaces,
  createNewWorkspace,
  listWorkspaces,
  removeWorkspace,
  renameWorkspace,
} from "../services/workspace";
import { scanWorkspace } from "../services/treeCrawler";
import { createFolder, createNote, renameItem, deleteItem } from "../services/workspaceFs";

// ============================================
// INTERFACE DO ESTADO
// ============================================

interface ProjectViewState {
  folderPath: string;
  folderRelativePath: string;
  folderName: string;
  view: 'table' | 'kanban';
}

interface ExplorerViewState {
  folderPath: string;
  folderRelativePath: string;
  folderName: string;
}

interface RenamingItem {
  path: string;
  type: 'folder' | 'file';
  isNew: boolean;
  suggestedName: string;
}

interface WorkspaceState {
  // Workspaces
  workspaces: Workspace[];
  isLoadingWorkspaces: boolean;
  workspacesError: string | null;

  // Estruturas de arquivos (cache em memória)
  workspaceStructures: Record<string, FileSystemNode[]>; // workspaceId -> tree
  isLoadingStructure: Record<string, boolean>; // workspaceId -> loading

  // Estado da UI
  expandedFolders: Set<string>; // Set de paths absolutos
  activeFilePath: string | null; // Caminho relativo codificado
  activeWorkspaceId: string | null;
  
  // Estado da visualização de projeto (Table/Kanban)
  projectView: ProjectViewState | null;
  
  // Estado da visualização Explorer
  explorerView: ExplorerViewState | null;
  
  // Estado de renome
  renamingItem: RenamingItem | null;

  // Ações de workspaces
  initializeWorkspaces: () => Promise<void>;
  addWorkspace: (name: string, path: string) => Promise<void>;
  removeWorkspace: (id: string) => Promise<void>;
  renameWorkspace: (id: string, newName: string) => Promise<void>;
  refreshWorkspaces: () => Promise<void>;

  // Ações de estrutura
  scanWorkspace: (workspaceId: string) => Promise<void>;
  reconcileAllWorkspaces: () => Promise<void>;

  // Ações de UI
  toggleFolder: (path: string) => void;
  expandFolder: (path: string) => void;
  collapseFolder: (path: string) => void;
  selectFile: (workspaceId: string, relativePath: string) => void;
  clearSelection: () => void;
  
  // Ações de visualização de projeto
  openProjectView: (folderPath: string, folderRelativePath: string, folderName: string, view?: 'table' | 'kanban') => void;
  closeProjectView: () => void;
  
  // Ações de navegação Explorer
  navigateToFolder: (folderPath: string, folderRelativePath: string, folderName: string) => void;
  navigateUp: () => void;
  navigateToRoot: () => void;
  closeExplorerView: () => void;
  
  // Ações de renome
  startRenaming: (path: string, type: 'folder' | 'file', isNew: boolean, suggestedName: string) => void;
  cancelRenaming: () => void;
  confirmRename: (newName: string) => Promise<void>;

  // Ações de arquivo/pasta (LEGACY - com popup)
  createFolder: (workspaceId: string, parentPath: string | null, folderName: string) => Promise<void>;
  createNote: (workspaceId: string, parentPath: string | null, title: string) => Promise<string>;
  
  // Ações de arquivo/pasta (NOVO - com rename automático)
  createFolderWithRename: (workspaceId: string, parentPath: string | null) => Promise<string>;
  createNoteWithRenameAndOpen: (workspaceId: string, parentPath: string | null) => Promise<void>;
  
  renameItem: (workspaceId: string, itemPath: string, newName: string) => Promise<void>;
  deleteItem: (workspaceId: string, itemPath: string) => Promise<void>;
}

// ============================================
// STORE COM PERSISTÊNCIA
// ============================================

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      // ==================== ESTADO INICIAL ====================
      workspaces: [],
      isLoadingWorkspaces: false,
      workspacesError: null,

      workspaceStructures: {},
      isLoadingStructure: {},

      expandedFolders: new Set(),
      activeFilePath: null,
      activeWorkspaceId: null,
      projectView: null,
      explorerView: null,
      renamingItem: null,

      // ==================== AÇÕES DE WORKSPACES ====================

      initializeWorkspaces: async () => {
        console.log("[workspaceStore] initializeWorkspaces iniciado");
        set({ isLoadingWorkspaces: true, workspacesError: null });
        try {
          const workspaces = await initializeWorkspaces();
          console.log("[workspaceStore] Workspaces carregados:", workspaces.length);
          set({ workspaces, isLoadingWorkspaces: false });
          console.log("[workspaceStore] Store atualizada com", workspaces.length, "workspaces");

          // Scan inicial para carregar estrutura existente (apenas na inicialização)
          // Depois o watcher cuida das atualizações
          console.log("[workspaceStore] Iniciando scan inicial...");
          for (const workspace of workspaces) {
            try {
              await get().scanWorkspace(workspace.id);
            } catch (err) {
              console.error(`[workspaceStore] Erro no scan inicial ${workspace.name}:`, err);
            }
          }
          console.log("[workspaceStore] Scan inicial completo!");
        } catch (error) {
          console.error("[workspaceStore] Erro ao inicializar workspaces:", error);
          set({
            workspacesError: error instanceof Error ? error.message : "Erro ao carregar workspaces",
            isLoadingWorkspaces: false,
          });
        }
      },

      addWorkspace: async (name: string, path: string) => {
        try {
          const workspace = await createNewWorkspace(name, path);
          set((state) => ({
            workspaces: [...state.workspaces, workspace],
          }));

          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
          console.log("[workspaceStore] Watcher sera iniciado para novo workspace:", workspace.name);
        } catch (error) {
          console.error("Erro ao adicionar workspace:", error);
          throw error;
        }
      },

      removeWorkspace: async (id: string) => {
        try {
          await removeWorkspace(id);
          set((state) => {
            const newStructures = { ...state.workspaceStructures };
            delete newStructures[id];

            return {
              workspaces: state.workspaces.filter((w) => w.id !== id),
              workspaceStructures: newStructures,
              activeWorkspaceId: state.activeWorkspaceId === id ? null : state.activeWorkspaceId,
            };
          });
        } catch (error) {
          console.error("Erro ao remover workspace:", error);
          throw error;
        }
      },

      renameWorkspace: async (id: string, newName: string) => {
        try {
          await renameWorkspace(id, newName);
          set((state) => ({
            workspaces: state.workspaces.map((w) => (w.id === id ? { ...w, name: newName } : w)),
          }));
        } catch (error) {
          console.error("Erro ao renomear workspace:", error);
          throw error;
        }
      },

      refreshWorkspaces: async () => {
        try {
          const workspaces = await listWorkspaces();
          set({ workspaces });
        } catch (error) {
          console.error("Erro ao atualizar workspaces:", error);
          throw error;
        }
      },

      // ==================== AÇÕES DE ESTRUTURA ====================

      scanWorkspace: async (workspaceId: string) => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) return;

        set((state) => ({
          isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: true },
          workspacesError: null,
        }));

        try {
          const structure = await scanWorkspace(workspace);
          set((state) => ({
            workspaceStructures: { ...state.workspaceStructures, [workspaceId]: structure },
            isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: false },
          }));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Erro desconhecido ao escanear workspace";
          console.error(`Erro ao escanear workspace ${workspaceId}:`, error);
          set((state) => ({
            workspaceStructures: { ...state.workspaceStructures, [workspaceId]: [] },
            isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: false },
            workspacesError: errorMessage,
          }));
        }
      },

      reconcileAllWorkspaces: async () => {
        // NOTA: Funcao deprecada - agora usamos Rust watcher + eventos
        // O watcher detecta mudancas automaticamente e emite eventos
        console.log("[workspaceStore] reconcileAllWorkspaces deprecado - usando watcher");
      },

      // ==================== AÇÕES DE UI ====================

      toggleFolder: (path: string) => {
        set((state) => {
          const newExpanded = new Set(state.expandedFolders);
          if (newExpanded.has(path)) {
            newExpanded.delete(path);
          } else {
            newExpanded.add(path);
          }
          return { expandedFolders: newExpanded };
        });
      },

      expandFolder: (path: string) => {
        set((state) => {
          const newExpanded = new Set(state.expandedFolders);
          newExpanded.add(path);
          return { expandedFolders: newExpanded };
        });
      },

      collapseFolder: (path: string) => {
        set((state) => {
          const newExpanded = new Set(state.expandedFolders);
          newExpanded.delete(path);
          return { expandedFolders: newExpanded };
        });
      },

      selectFile: (workspaceId: string, relativePath: string) => {
        set({
          activeWorkspaceId: workspaceId,
          activeFilePath: relativePath,
        });
      },

      clearSelection: () => {
        set({
          activeFilePath: null,
          activeWorkspaceId: null,
        });
      },

      // ==================== AÇÕES DE VISUALIZAÇÃO DE PROJETO ====================

      openProjectView: (folderPath: string, folderRelativePath: string, folderName: string, view: 'table' | 'kanban' = 'table') => {
        set({
          projectView: {
            folderPath,
            folderRelativePath,
            folderName,
            view,
          },
          activeFilePath: null, // Clear file selection when opening project view
        });
      },

      closeProjectView: () => {
        set({
          projectView: null,
        });
      },

      // ==================== AÇÕES DE NAVEGAÇÃO EXPLORER ====================

      navigateToFolder: (folderPath: string, folderRelativePath: string, folderName: string) => {
        set({
          explorerView: {
            folderPath,
            folderRelativePath,
            folderName,
          },
          projectView: null,
          // NÃO limpar activeFilePath - permite navegar enquanto arquivo está aberto
        });
      },

      navigateUp: () => {
        const { explorerView } = get();
        if (!explorerView) return;

        // Calcula o caminho do pai
        const lastSlash = explorerView.folderRelativePath.lastIndexOf('/');
        if (lastSlash === -1) {
          // Já está na raiz
          get().navigateToRoot();
          return;
        }

        const parentRelativePath = explorerView.folderRelativePath.substring(0, lastSlash);
        const workspace = get().workspaces.find(w => w.id === get().activeWorkspaceId);
        if (!workspace) return;

        const parentPath = `${workspace.path}/${parentRelativePath}`;
        const parentName = parentRelativePath.split('/').pop() || 'Workspace';

        set({
          explorerView: {
            folderPath: parentPath,
            folderRelativePath: parentRelativePath,
            folderName: parentName,
          },
        });
      },

      navigateToRoot: () => {
        set({
          explorerView: null,
          projectView: null,
          activeFilePath: null,
        });
      },

      closeExplorerView: () => {
        set({ explorerView: null });
      },

      // ==================== AÇÕES DE RENOME ====================

      startRenaming: (path: string, type: 'folder' | 'file', isNew: boolean, suggestedName: string) => {
        set({
          renamingItem: {
            path,
            type,
            isNew,
            suggestedName,
          },
        });
      },

      cancelRenaming: () => {
        const { renamingItem } = get();
        
        if (renamingItem?.isNew) {
          // Se era um item novo, deleta ele
          const workspace = get().workspaces.find(w => renamingItem.path.startsWith(w.path));
          if (workspace) {
            get().deleteItem(workspace.id, renamingItem.path);
          }
        }
        
        set({ renamingItem: null });
      },

      confirmRename: async (newName: string) => {
        const { renamingItem } = get();
        if (!renamingItem) return;

        const workspace = get().workspaces.find(w => renamingItem.path.startsWith(w.path));
        if (!workspace) {
          set({ renamingItem: null });
          return;
        }

        try {
          const finalName = renamingItem.type === 'file' 
            ? newName.replace(/\.json$/, '')
            : newName;

          if (finalName.trim() && finalName !== renamingItem.suggestedName) {
            await get().renameItem(workspace.id, renamingItem.path, finalName.trim());
          }
        } catch (error) {
          console.error('Erro ao renomear:', error);
          if (renamingItem.isNew) {
            await get().deleteItem(workspace.id, renamingItem.path);
          }
        } finally {
          set({ renamingItem: null });
        }
      },

      // ==================== AÇÕES DE ARQUIVO/PASTA ====================

      createFolder: async (workspaceId: string, parentPath: string | null, folderName: string) => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) throw new Error("Workspace não encontrado");

        try {
          await createFolder(workspace, parentPath, folderName);
          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
        } catch (error) {
          console.error("Erro ao criar pasta:", error);
          throw error;
        }
      },

      createNote: async (workspaceId: string, parentPath: string | null, title: string): Promise<string> => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) throw new Error("Workspace não encontrado");

        try {
          set({ workspacesError: null });
          const relativePath = await createNote(workspace, parentPath, title);
          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
          return relativePath;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Erro ao criar nota";
          console.error("Erro ao criar nota:", error);
          set({ workspacesError: errorMessage });
          throw error;
        }
      },

      // ==================== AÇÕES DE CRIAÇÃO COM RENAME (NOVO) ====================

      createFolderWithRename: async (workspaceId: string, parentPath: string | null): Promise<string> => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) throw new Error("Workspace não encontrado");

        try {
          // Gera nome único
          const baseName = "Nova pasta";
          let counter = 0;
          let folderName = baseName;
          
          const { exists } = await import('@tauri-apps/plugin-fs');
          const { join } = await import('@tauri-apps/api/path');
          
          const targetDir = parentPath || workspace.path;
          
          while (await exists(await join(targetDir, folderName))) {
            counter++;
            folderName = `${baseName} (${counter})`;
          }
          
          // Cria a pasta
          const newFolderPath = await createFolder(workspace, parentPath, folderName);
          
          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
          
          // Expande a pasta pai
          if (parentPath) {
            get().expandFolder(parentPath);
          }
          
          // Inicia modo renome
          get().startRenaming(newFolderPath, 'folder', true, folderName);
          
          return newFolderPath;
        } catch (error) {
          console.error("Erro ao criar pasta:", error);
          throw error;
        }
      },

      createNoteWithRenameAndOpen: async (workspaceId: string, parentPath: string | null): Promise<void> => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) throw new Error("Workspace não encontrado");

        try {
          // Gera nome único
          const baseName = "Nova Nota";
          let counter = 0;
          let fileName = baseName;
          
          const { exists } = await import('@tauri-apps/plugin-fs');
          const { join } = await import('@tauri-apps/api/path');
          
          const targetDir = parentPath || workspace.path;
          
          while (await exists(await join(targetDir, `${fileName}.json`))) {
            counter++;
            fileName = `${baseName} (${counter})`;
          }
          
          // Cria a nota
          const relativePath = await createNote(workspace, parentPath, fileName);
          const { join: joinPath } = await import('@tauri-apps/api/path');
          const fullPath = await joinPath(workspace.path, relativePath);
          
          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
          
          // Abre a nota no editor
          get().selectFile(workspaceId, relativePath);
          
          // Inicia modo renome
          get().startRenaming(fullPath, 'file', true, fileName);
          
        } catch (error) {
          console.error("Erro ao criar nota:", error);
          throw error;
        }
      },

      renameItem: async (workspaceId: string, itemPath: string, newName: string) => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) throw new Error("Workspace não encontrado");

        try {
          await renameItem(workspace, itemPath, newName);
          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
        } catch (error) {
          console.error("Erro ao renomear item:", error);
          throw error;
        }
      },

      deleteItem: async (workspaceId: string, itemPath: string) => {
        try {
          await deleteItem(itemPath);
          // NOTA: Scan manual desabilitado - Rust watcher detecta e emite evento
          
          // Se o arquivo deletado estava selecionado, limpa seleção
          const { activeWorkspaceId, activeFilePath } = get();
          if (activeWorkspaceId === workspaceId) {
            const relativePath = itemPath.replace(
              get().workspaces.find((w) => w.id === workspaceId)?.path || "",
              ""
            ).replace(/^[/\\]/, "");
            
            if (activeFilePath === relativePath) {
              get().clearSelection();
            }
          }
        } catch (error) {
          console.error("Erro ao deletar item:", error);
          throw error;
        }
      },
    }),
    {
      name: "notionmd-workspace-storage",
      partialize: (state) => ({
        expandedFolders: Array.from(state.expandedFolders), // Converte Set para Array
        activeFilePath: state.activeFilePath,
        activeWorkspaceId: state.activeWorkspaceId,
      }),
      onRehydrateStorage: () => (state) => {
        // Converte Array de volta para Set ao carregar
        if (state && Array.isArray(state.expandedFolders)) {
          state.expandedFolders = new Set(state.expandedFolders);
        }
      },
    }
  )
);

// ============================================
// SELECTORS (HELPERS)
// ============================================

export const selectActiveWorkspace = (state: WorkspaceState) => {
  return state.workspaces.find((w) => w.id === state.activeWorkspaceId);
};

export const selectActiveFileNode = (state: WorkspaceState): FileSystemNode | null => {
  if (!state.activeWorkspaceId || !state.activeFilePath) return null;

  const structure = state.workspaceStructures[state.activeWorkspaceId];
  if (!structure) return null;

  // Busca recursivamente
  const findNode = (nodes: FileSystemNode[]): FileSystemNode | null => {
    for (const node of nodes) {
      if (node.relativePath === state.activeFilePath) {
        return node;
      }
      if (node.children) {
        const found = findNode(node.children);
        if (found) return found;
      }
    }
    return null;
  };

  return findNode(structure);
};

export const selectIsFolderExpanded = (state: WorkspaceState, path: string): boolean => {
  return state.expandedFolders.has(path);
};
