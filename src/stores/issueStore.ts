import { create } from 'zustand';
import type { Issue } from '../services/issueApi';
import type { State } from '../services/stateApi';
import * as issueApi from '../services/issueApi';
import * as stateApi from '../services/stateApi';

interface IssueStoreState {
  // State
  issues: Issue[];
  states: State[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadStates: (projectId: string) => Promise<void>;
  loadIssues: (projectId: string) => Promise<void>;
  createIssue: (dto: {
    project_id: string;
    title: string;
    description?: string;
    priority?: string;
  }, reporterId: string) => Promise<Issue>;
  updateIssueState: (issueId: string, stateId: string, actorId: string) => Promise<void>;
  updateIssue: (issueId: string, updates: Partial<{
    title: string;
    description: string;
    priority: string;
    module_id: string | null;
  }>) => Promise<void>;
  clearError: () => void;
  
  // Getters
  getIssuesByState: (stateId: string) => Issue[];
}

export const useIssueStore = create<IssueStoreState>((set, get) => ({
  // Initial state
  issues: [],
  states: [],
  isLoading: false,
  error: null,

  // Load states for project
  loadStates: async (projectId: string) => {
    set({ isLoading: true, error: null });
    try {
      const states = await stateApi.getStates(projectId);
      set({ states, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load states', 
        isLoading: false 
      });
    }
  },

  // Load issues for project
  loadIssues: async (projectId: string) => {
    set({ isLoading: true, error: null });
    try {
      const issues = await issueApi.getIssues(projectId);
      set({ issues, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load issues', 
        isLoading: false 
      });
    }
  },

  // Create new issue
  createIssue: async (dto, reporterId) => {
    set({ isLoading: true, error: null });
    try {
      const issue = await issueApi.createIssue(dto, reporterId);
      set((state) => ({
        issues: [...state.issues, issue],
        isLoading: false,
      }));
      return issue;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create issue', 
        isLoading: false 
      });
      throw error;
    }
  },

  // Update issue state (for drag & drop)
  updateIssueState: async (issueId: string, stateId: string, actorId: string) => {
    set({ isLoading: true, error: null });
    try {
      await issueApi.updateIssueState(issueId, stateId, actorId);
      
      // Update local state
      set((state) => ({
        issues: state.issues.map((issue) =>
          issue.id === issueId ? { ...issue, state_id: stateId } : issue
        ),
        isLoading: false,
      }));
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update issue state', 
        isLoading: false 
      });
      throw error;
    }
  },

  // Update issue properties
  updateIssue: async (issueId: string, updates) => {
    set({ isLoading: true, error: null });
    try {
      await issueApi.updateIssue(issueId, updates);
      
      // Update local state
      set((state) => ({
        issues: state.issues.map((issue) =>
          issue.id === issueId ? { ...issue, ...updates, updated_at: Date.now() } as Issue : issue
        ),
        isLoading: false,
      }));
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update issue', 
        isLoading: false 
      });
      throw error;
    }
  },

  // Clear error
  clearError: () => {
    set({ error: null });
  },

  // Get issues by state
  getIssuesByState: (stateId: string) => {
    return get().issues.filter((issue) => issue.state_id === stateId);
  },
}));