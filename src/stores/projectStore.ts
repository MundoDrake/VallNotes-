import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project } from '../services/projectApi';
import * as projectApi from '../services/projectApi';

interface ProjectState {
  // State
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadProjects: (workspaceId: string) => Promise<void>;
  createProject: (dto: {
    workspace_id: string;
    name: string;
    slug: string;
    description?: string;
    identifier: string;
  }) => Promise<Project>;
  setCurrentProject: (project: Project | null) => void;
  clearError: () => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      // Initial state
      projects: [],
      currentProject: null,
      isLoading: false,
      error: null,

      // Load projects for workspace
      loadProjects: async (workspaceId: string) => {
        set({ isLoading: true, error: null });
        try {
          const projects = await projectApi.getProjects(workspaceId);
          set({ projects, isLoading: false });
          
          // Set first project as current if none selected
          if (!get().currentProject && projects.length > 0) {
            set({ currentProject: projects[0] });
          }
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to load projects', 
            isLoading: false 
          });
        }
      },

      // Create new project
      createProject: async (dto) => {
        set({ isLoading: true, error: null });
        try {
          const project = await projectApi.createProject({
            ...dto,
            icon: undefined,
            color: undefined,
          });
          set((state) => ({
            projects: [...state.projects, project],
            isLoading: false,
          }));
          return project;
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to create project', 
            isLoading: false 
          });
          throw error;
        }
      },

      // Set current project
      setCurrentProject: (project: Project | null) => {
        set({ currentProject: project });
      },

      // Clear error
      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'plane-project-storage',
      partialize: (state) => ({ 
        currentProject: state.currentProject 
      }),
    }
  )
);