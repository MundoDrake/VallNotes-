import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      gcTime: 5 * 60 * 1000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

export const queryKeys = {
  // Workspace
  workspaces: () => ["workspaces"] as const,
  workspace: (id: string) => ["workspace", id] as const,

  // Projects
  projects: (workspaceId: string) => ["projects", workspaceId] as const,
  project: (id: string) => ["project", id] as const,

  // States
  states: (projectId: string) => ["states", projectId] as const,

  // Labels
  labels: (projectId: string) => ["labels", projectId] as const,

  // Issues
  issues: (projectId: string) => ["issues", projectId] as const,
  issuesByState: (projectId: string, stateId: string) => ["issues", projectId, "state", stateId] as const,
  issue: (id: string) => ["issue", id] as const,
  issueDetails: (id: string) => ["issue-details", id] as const,
  subIssues: (parentId: string) => ["sub-issues", parentId] as const,
  issueSearch: (projectId: string, query: string) => ["issue-search", projectId, query] as const,

  // Cycles
  cycles: (projectId: string) => ["cycles", projectId] as const,
  cycleWithMeta: (cycleId: string) => ["cycle-meta", cycleId] as const,
  cycleIssues: (cycleId: string) => ["cycle-issues", cycleId] as const,

  // Modules
  modules: (projectId: string) => ["modules", projectId] as const,
  moduleWithMeta: (moduleId: string) => ["module-meta", moduleId] as const,
  moduleIssues: (moduleId: string) => ["module-issues", moduleId] as const,

  // Pages
  pages: (projectId: string, parentId?: string) => ["pages", projectId, parentId ?? "root"] as const,
  page: (id: string) => ["page", id] as const,
  pageBacklinks: (pageId: string) => ["page-backlinks", pageId] as const,
  pageSearch: (projectId: string, query: string) => ["page-search", projectId, query] as const,

  // Views
  views: (projectId: string) => ["views", projectId] as const,
} as const;
