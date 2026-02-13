import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Workspace, FileSystemNode, VallNotesConfig } from "../types";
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
  // Workspaces (source of truth: Rust backend SQLite)
  workspaces: Workspace[];
  isLoadingWorkspaces: boolean;
  workspacesError: string | null;

  // Estruturas de arquivos (cache em memória, populado via FS scan)
  workspaceStructures: Record<string, FileSystemNode[]>;
  isLoadingStructure: Record<string, boolean>;

  // Cache de configs de pasta (evita re-leitura do arquivo)
  folderConfigsCache: Record<string, VallNotesConfig | null>; // VallNotesConfig ou null

  // Estado do layout (persistido em localStorage)
  layoutMode: 'full' | 'split';

  // Estado da UI (persistido em localStorage)
  expandedFolders: Set<string>;
  activeFilePath: string | null;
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
  openFolder: (folderPath: string, folderRelativePath: string, folderName: string, hasFolderConfig: boolean) => void;
  navigateUp: () => void;
  navigateToRoot: () => void;
  closeExplorerView: () => void;

  // Ações de cache
  setFolderConfig: (path: string, config: VallNotesConfig | null) => void;
  getFolderConfig: (path: string) => VallNotesConfig | null | undefined;

  // Ações de layout
  setLayoutMode: (mode: 'full' | 'split') => void;

  // Ações de renome
  startRenaming: (path: string, type: 'folder' | 'file', isNew: boolean, suggestedName: string) => void;
  cancelRenaming: () => void;
  confirmRename: (newName: string) => Promise<void>;

  // Ações de arquivo/pasta (LEGACY - com popup)
  createFolder: (workspaceId: string, parentPath: string | null, folderName: string) => Promise<void>;
  createNote: (workspaceId: string, parentPath: string | null, title: string) => Promise<string>;

  // Ações de arquivo/pasta (com rename automático)
  createFolderWithRename: (workspaceId: string, parentPath: string | null) => Promise<string>;
  createNoteWithRenameAndOpen: (workspaceId: string, parentPath: string | null) => Promise<void>;

  renameItem: (workspaceId: string, itemPath: string, newName: string) => Promise<void>;
  deleteItem: (workspaceId: string, itemPath: string) => Promise<void>;
}

// ============================================
// STORE
// localStorage persiste APENAS estado de UI (expandedFolders, activeFile, etc.)
// Dados de workspace vêm EXCLUSIVAMENTE do backend Rust (SQLite)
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
      folderConfigsCache: {},

      layoutMode: 'full',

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
          // Lê workspaces do backend Rust (SQLite)
          const workspaces = await initializeWorkspaces();
          console.log("[workspaceStore] Workspaces carregados:", workspaces.length);
          set({ workspaces, isLoadingWorkspaces: false });

          // Scan filesystem para cada workspace (popula cache em memória)
          for (const workspace of workspaces) {
            get().scanWorkspace(workspace.id).catch((err) => {
              console.error(`[workspaceStore] Scan error ${workspace.name}:`, err);
            });
          }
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
          // Cria workspace no backend Rust (SQLite)
          const workspace = await createNewWorkspace(name, path);
          set((state) => ({
            workspaces: [...state.workspaces, workspace],
          }));

          // Scan do novo workspace para popular a sidebar
          get().scanWorkspace(workspace.id).catch((err) => {
            console.error(`[workspaceStore] Scan error ${workspace.name}:`, err);
          });
        } catch (error) {
          console.error("Erro ao adicionar workspace:", error);
          throw error;
        }
      },

      removeWorkspace: async (id: string) => {
        try {
          // Remove workspace do backend Rust (SQLite)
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
          // Renomeia workspace no backend Rust (SQLite)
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
          // Re-lê workspaces do backend Rust (SQLite)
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

        // Show loading only if no cached data
        const hasCachedData = (get().workspaceStructures[workspaceId] || []).length > 0;
        if (!hasCachedData) {
          set((state) => ({
            isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: true },
            workspacesError: null,
          }));
        }

        try {
          // Scan filesystem e popula cache em memória
          const structure = await scanWorkspace(workspace);
          set((state) => ({
            workspaceStructures: { ...state.workspaceStructures, [workspaceId]: structure },
            isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: false },
          }));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Erro desconhecido ao escanear workspace";
          console.error(`Erro ao escanear workspace ${workspaceId}:`, error);
          if (!hasCachedData) {
            set((state) => ({
              workspaceStructures: { ...state.workspaceStructures, [workspaceId]: [] },
              isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: false },
              workspacesError: errorMessage,
            }));
          } else {
            set((state) => ({
              isLoadingStructure: { ...state.isLoadingStructure, [workspaceId]: false },
            }));
          }
        }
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
        console.log("[workspaceStore] selectFile:", workspaceId, relativePath);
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
          activeFilePath: null,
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
        });
      },

      // Nova ação: abre pasta em uma única atualização (combina navegação + expansão)
      openFolder: (folderPath: string, folderRelativePath: string, folderName: string, hasFolderConfig: boolean) => {
        set((state) => {
          const newExpanded = new Set(state.expandedFolders);
          newExpanded.add(folderPath);

          if (hasFolderConfig) {
            return {
              projectView: {
                folderPath,
                folderRelativePath,
                folderName,
                view: 'table' as const,
              },
              explorerView: null,
              activeFilePath: null,
              expandedFolders: newExpanded,
            };
          } else {
            return {
              explorerView: {
                folderPath,
                folderRelativePath,
                folderName,
              },
              projectView: null,
              expandedFolders: newExpanded,
            };
          }
        });
      },

      // Ação para cache de folder configs
      setFolderConfig: (path: string, config: VallNotesConfig | null) => {
        set((state) => ({
          folderConfigsCache: { ...state.folderConfigsCache, [path]: config },
        }));
      },

      // Getter para cache de folder configs (síncrono, sem I/O)
      getFolderConfig: (path: string) => {
        return get().folderConfigsCache[path];
      },

      // Ação para mudar modo de layout
      setLayoutMode: (mode: 'full' | 'split') => {
        set({ layoutMode: mode });
      },

      navigateUp: () => {
        const { explorerView } = get();
        if (!explorerView) return;

        const lastSlash = explorerView.folderRelativePath.lastIndexOf('/');
        if (lastSlash === -1) {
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
          const workspace = get().workspaces.find(w => renamingItem.path.startsWith(w.path));
          if (workspace) {
            get().deleteItem(workspace.id, renamingItem.path);
          }
        }

        set({ renamingItem: null });
      },

      confirmRename: async (newName: string) => {
        const { renamingItem } = get();
        console.log("[workspaceStore] confirmRename:", newName, renamingItem);
        if (!renamingItem) return;

        const workspace = get().workspaces.find(w => renamingItem.path.startsWith(w.path));
        if (!workspace) {
          console.error("[workspaceStore] Workspace not found for path:", renamingItem.path);
          set({ renamingItem: null });
          return;
        }

        try {
          const finalName = renamingItem.type === 'file'
            ? newName.replace(/\.json$/, '')
            : newName;

          if (finalName.trim() && finalName !== renamingItem.suggestedName) {
            console.log("[workspaceStore] Executing renameItem...");
            await get().renameItem(workspace.id, renamingItem.path, finalName.trim());
          } else {
            console.log("[workspaceStore] Rename skipped (empty or same name)");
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
          // Rescan para atualizar sidebar
          await get().scanWorkspace(workspaceId);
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
          // Rescan para atualizar sidebar
          await get().scanWorkspace(workspaceId);
          return relativePath;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Erro ao criar nota";
          console.error("Erro ao criar nota:", error);
          set({ workspacesError: errorMessage });
          throw error;
        }
      },

      // ==================== AÇÕES DE CRIAÇÃO COM RENAME ====================

      createFolderWithRename: async (workspaceId: string, parentPath: string | null): Promise<string> => {
        const workspace = get().workspaces.find((w) => w.id === workspaceId);
        if (!workspace) throw new Error("Workspace não encontrado");

        try {
          const baseName = "Nova pasta";
          let counter = 0;
          let folderName = baseName;

          const { exists } = await import('@tauri-apps/plugin-fs');
          const { join } = await import('@tauri-apps/api/path');

          const targetDir = parentPath || workspace.path;
          console.log('[createFolderWithRename] parentPath:', parentPath, 'targetDir:', targetDir);

          while (await exists(await join(targetDir, folderName))) {
            counter++;
            folderName = `${baseName} (${counter})`;
          }

          const newFolderPath = await createFolder(workspace, parentPath, folderName);
          console.log('[createFolderWithRename] newFolderPath:', newFolderPath);

          // Rescan para atualizar sidebar
          await get().scanWorkspace(workspaceId);

          if (parentPath) {
            get().expandFolder(parentPath);
          }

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
          const baseName = "Nova Nota";
          let counter = 0;
          let fileName = baseName;

          const { exists } = await import('@tauri-apps/plugin-fs');
          const { join } = await import('@tauri-apps/api/path');

          const targetDir = parentPath || workspace.path;
          console.log('[createNoteWithRenameAndOpen] parentPath:', parentPath, 'targetDir:', targetDir);

          while (await exists(await join(targetDir, `${fileName}.json`))) {
            counter++;
            fileName = `${baseName} (${counter})`;
          }

          const relativePath = await createNote(workspace, parentPath, fileName);
          console.log('[createNoteWithRenameAndOpen] relativePath:', relativePath);
          const { join: joinPath } = await import('@tauri-apps/api/path');
          const fullPath = await joinPath(workspace.path, relativePath);
          console.log('[createNoteWithRenameAndOpen] fullPath:', fullPath);

          // Rescan para atualizar sidebar
          await get().scanWorkspace(workspaceId);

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
          // Rescan para atualizar sidebar
          await get().scanWorkspace(workspaceId);
        } catch (error) {
          console.error("Erro ao renomear item:", error);
          throw error;
        }
      },

      deleteItem: async (workspaceId: string, itemPath: string) => {
        try {
          await deleteItem(itemPath);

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

          // Rescan para atualizar sidebar
          await get().scanWorkspace(workspaceId);
        } catch (error) {
          console.error("Erro ao deletar item:", error);
          throw error;
        }
      },
    }),
    {
      name: "notionmd-workspace-ui",
      partialize: (state) => ({
        // Persiste APENAS estado de UI, nunca dados de workspace
        expandedFolders: Array.from(state.expandedFolders),
        activeFilePath: state.activeFilePath,
        activeWorkspaceId: state.activeWorkspaceId,
        layoutMode: state.layoutMode,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.expandedFolders)) {
          state.expandedFolders = new Set(state.expandedFolders);
        }
      },
    }
  )
);

// ============================================
// SELECTORS
// ============================================

export const selectActiveWorkspace = (state: WorkspaceState) => {
  return state.workspaces.find((w) => w.id === state.activeWorkspaceId);
};

export const selectActiveFileNode = (state: WorkspaceState): FileSystemNode | null => {
  if (!state.activeWorkspaceId || !state.activeFilePath) return null;

  const structure = state.workspaceStructures[state.activeWorkspaceId];
  if (!structure) return null;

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
