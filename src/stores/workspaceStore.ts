import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Workspace } from '../services/workspaceApi';
import * as workspaceApi from '../services/workspaceApi';

interface WorkspaceState {
  // State
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadWorkspaces: () => Promise<void>;
  createWorkspace: (name: string, slug: string) => Promise<Workspace>;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  clearError: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      // Initial state
      workspaces: [],
      currentWorkspace: null,
      isLoading: false,
      error: null,

      // Load all workspaces
      loadWorkspaces: async () => {
        set({ isLoading: true, error: null });
        try {
          const workspaces = await workspaceApi.getWorkspaces();
          set({ workspaces, isLoading: false });
          
          // Set first workspace as current if none selected
          if (!get().currentWorkspace && workspaces.length > 0) {
            set({ currentWorkspace: workspaces[0] });
          }
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to load workspaces', 
            isLoading: false 
          });
        }
      },

      // Create new workspace
      createWorkspace: async (name: string, slug: string) => {
        set({ isLoading: true, error: null });
        try {
          const workspace = await workspaceApi.createWorkspace({ name, slug });
          set((state) => ({
            workspaces: [...state.workspaces, workspace],
            isLoading: false,
          }));
          return workspace;
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to create workspace', 
            isLoading: false 
          });
          throw error;
        }
      },

      // Set current workspace
      setCurrentWorkspace: (workspace: Workspace | null) => {
        set({ currentWorkspace: workspace });
      },

      // Clear error
      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'plane-workspace-storage',
      partialize: (state) => ({ 
        currentWorkspace: state.currentWorkspace 
      }),
    }
  )
);