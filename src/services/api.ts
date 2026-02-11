import { invoke } from "@tauri-apps/api/core";
import type {
  Workspace, Project, State, Label, Issue, IssueWithDetails,
  Cycle, CycleWithMeta, Module, ModuleWithMeta, Page, View,
  Priority, StateGroup, CycleStatus, ModuleStatus, ViewType,
} from "../types/models";

// ============================================
// WORKSPACE API
// ============================================

export const workspaceApi = {
  create: (name: string, slug: string, description?: string) =>
    invoke<Workspace>("create_workspace", { name, slug, description: description ?? null }),

  get: (id: string) =>
    invoke<Workspace | null>("get_workspace", { id }),

  getAll: () =>
    invoke<Workspace[]>("get_all_workspaces"),

  update: (workspace: Workspace) =>
    invoke<Workspace>("update_workspace", { workspace }),

  delete: (id: string) =>
    invoke<void>("delete_workspace", { id }),
};

// ============================================
// PROJECT API
// ============================================

export const projectApi = {
  create: (workspaceId: string, name: string, description?: string, icon?: string, coverColor?: string) =>
    invoke<Project>("create_project", {
      workspaceId, name,
      description: description ?? null,
      icon: icon ?? null,
      coverColor: coverColor ?? null,
    }),

  get: (id: string) =>
    invoke<Project | null>("get_project", { id }),

  getByWorkspace: (workspaceId: string) =>
    invoke<Project[]>("get_workspace_projects", { workspaceId }),

  update: (project: Project) =>
    invoke<Project>("update_project", { project }),

  delete: (id: string) =>
    invoke<void>("delete_project", { id }),
};

// ============================================
// STATE API
// ============================================

export const stateApi = {
  getByProject: (projectId: string) =>
    invoke<State[]>("get_project_states", { projectId }),

  create: (projectId: string, name: string, color: string, stateGroup: StateGroup, sortOrder: number) =>
    invoke<State>("create_state", { projectId, name, color, stateGroup, sortOrder }),

  update: (state: State) =>
    invoke<State>("update_state", { state }),

  delete: (id: string) =>
    invoke<void>("delete_state", { id }),
};

// ============================================
// LABEL API
// ============================================

export const labelApi = {
  getByProject: (projectId: string) =>
    invoke<Label[]>("get_project_labels", { projectId }),

  create: (projectId: string, name: string, color: string) =>
    invoke<Label>("create_label", { projectId, name, color }),

  update: (label: Label) =>
    invoke<Label>("update_label", { label }),

  delete: (id: string) =>
    invoke<void>("delete_label", { id }),
};

// ============================================
// ISSUE API
// ============================================

export const issueApi = {
  create: (projectId: string, title: string, stateId?: string, priority?: Priority, parentId?: string) =>
    invoke<Issue>("create_issue", {
      projectId, title,
      stateId: stateId ?? null,
      priority: priority ?? "none",
      parentId: parentId ?? null,
    }),

  get: (id: string) =>
    invoke<Issue | null>("get_issue", { id }),

  getDetails: (issueId: string) =>
    invoke<IssueWithDetails | null>("get_issue_details", { issueId }),

  getByProject: (projectId: string) =>
    invoke<Issue[]>("get_project_issues", { projectId }),

  getByState: (projectId: string, stateId: string) =>
    invoke<Issue[]>("get_issues_by_state", { projectId, stateId }),

  getSubIssues: (parentId: string) =>
    invoke<Issue[]>("get_sub_issues", { parentId }),

  update: (issue: Issue) =>
    invoke<Issue>("update_issue", { issue }),

  updateState: (issueId: string, stateId: string) =>
    invoke<Issue>("update_issue_state", { issueId, stateId }),

  updatePriority: (issueId: string, priority: Priority) =>
    invoke<Issue>("update_issue_priority", { issueId, priority }),

  delete: (id: string) =>
    invoke<void>("delete_issue", { id }),

  search: (projectId: string, query: string) =>
    invoke<Issue[]>("search_issues", { projectId, query }),

  addLabel: (issueId: string, labelId: string) =>
    invoke<void>("add_issue_label", { issueId, labelId }),

  removeLabel: (issueId: string, labelId: string) =>
    invoke<void>("remove_issue_label", { issueId, labelId }),
};

// ============================================
// CYCLE API
// ============================================

export const cycleApi = {
  create: (projectId: string, name: string, description?: string, startDate?: number, endDate?: number) =>
    invoke<Cycle>("create_cycle", {
      projectId, name,
      description: description ?? null,
      startDate: startDate ?? null,
      endDate: endDate ?? null,
    }),

  getByProject: (projectId: string) =>
    invoke<Cycle[]>("get_project_cycles", { projectId }),

  getWithMeta: (cycleId: string) =>
    invoke<CycleWithMeta | null>("get_cycle_with_meta", { cycleId }),

  update: (cycle: Cycle) =>
    invoke<Cycle>("update_cycle", { cycle }),

  delete: (id: string) =>
    invoke<void>("delete_cycle", { id }),

  addIssue: (cycleId: string, issueId: string) =>
    invoke<void>("add_issue_to_cycle", { cycleId, issueId }),

  removeIssue: (cycleId: string, issueId: string) =>
    invoke<void>("remove_issue_from_cycle", { cycleId, issueId }),

  getIssues: (cycleId: string) =>
    invoke<Issue[]>("get_cycle_issues", { cycleId }),
};

// ============================================
// MODULE API
// ============================================

export const moduleApi = {
  create: (projectId: string, name: string, description?: string) =>
    invoke<Module>("create_module", {
      projectId, name,
      description: description ?? null,
    }),

  getByProject: (projectId: string) =>
    invoke<Module[]>("get_project_modules", { projectId }),

  getWithMeta: (moduleId: string) =>
    invoke<ModuleWithMeta | null>("get_module_with_meta", { moduleId }),

  update: (module: Module) =>
    invoke<Module>("update_module", { module }),

  delete: (id: string) =>
    invoke<void>("delete_module", { id }),

  addIssue: (moduleId: string, issueId: string) =>
    invoke<void>("add_issue_to_module", { moduleId, issueId }),

  removeIssue: (moduleId: string, issueId: string) =>
    invoke<void>("remove_issue_from_module", { moduleId, issueId }),

  getIssues: (moduleId: string) =>
    invoke<Issue[]>("get_module_issues", { moduleId }),
};

// ============================================
// PAGE API
// ============================================

export const pageApi = {
  create: (projectId: string, title: string, parentId?: string, icon?: string) =>
    invoke<Page>("create_page", {
      projectId, title,
      parentId: parentId ?? null,
      icon: icon ?? null,
    }),

  get: (id: string) =>
    invoke<Page | null>("get_page", { id }),

  getByProject: (projectId: string, parentId?: string) =>
    invoke<Page[]>("get_project_pages", { projectId, parentId: parentId ?? null }),

  update: (page: Page) =>
    invoke<Page>("update_page", { page }),

  delete: (id: string) =>
    invoke<void>("delete_page", { id }),

  search: (projectId: string, query: string) =>
    invoke<Page[]>("search_pages", { projectId, query }),

  createLink: (sourcePageId: string, targetPageId: string) =>
    invoke<void>("create_page_link", { sourcePageId, targetPageId }),

  getBacklinks: (pageId: string) =>
    invoke<Page[]>("get_page_backlinks", { pageId }),

  deleteLinksFrom: (sourcePageId: string) =>
    invoke<void>("delete_page_links_from", { sourcePageId }),
};

// ============================================
// VIEW API
// ============================================

export const viewApi = {
  create: (projectId: string, name: string, viewType: ViewType) =>
    invoke<View>("create_view", { projectId, name, viewType }),

  getByProject: (projectId: string) =>
    invoke<View[]>("get_project_views", { projectId }),

  update: (view: View) =>
    invoke<View>("update_view", { view }),

  delete: (id: string) =>
    invoke<void>("delete_view", { id }),
};
