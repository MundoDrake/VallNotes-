import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../lib/queryClient";
import {
  workspaceApi, projectApi, stateApi, labelApi, issueApi,
  cycleApi, moduleApi, pageApi, viewApi,
} from "../services/api";
import type { Issue, Page, Priority } from "../types/models";

// ============================================
// WORKSPACE HOOKS
// ============================================

export function useWorkspaces() {
  return useQuery({
    queryKey: queryKeys.workspaces(),
    queryFn: workspaceApi.getAll,
  });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name, slug, description }: { name: string; slug: string; description?: string }) =>
      workspaceApi.create(name, slug, description),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.workspaces() }),
  });
}

export function useDeleteWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => workspaceApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.workspaces() }),
  });
}

// ============================================
// PROJECT HOOKS
// ============================================

export function useProjects(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.projects(workspaceId ?? ""),
    queryFn: () => projectApi.getByWorkspace(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useProject(id: string | null) {
  return useQuery({
    queryKey: queryKeys.project(id ?? ""),
    queryFn: () => projectApi.get(id!),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ workspaceId, name, description, icon, coverColor }: {
      workspaceId: string; name: string; description?: string; icon?: string; coverColor?: string;
    }) => projectApi.create(workspaceId, name, description, icon, coverColor),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: queryKeys.projects(vars.workspaceId) }),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

// ============================================
// STATE HOOKS
// ============================================

export function useStates(projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.states(projectId ?? ""),
    queryFn: () => stateApi.getByProject(projectId!),
    enabled: !!projectId,
  });
}

// ============================================
// LABEL HOOKS
// ============================================

export function useLabels(projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.labels(projectId ?? ""),
    queryFn: () => labelApi.getByProject(projectId!),
    enabled: !!projectId,
  });
}

export function useCreateLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, name, color }: { projectId: string; name: string; color: string }) =>
      labelApi.create(projectId, name, color),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: queryKeys.labels(vars.projectId) }),
  });
}

// ============================================
// ISSUE HOOKS
// ============================================

export function useIssues(projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.issues(projectId ?? ""),
    queryFn: () => issueApi.getByProject(projectId!),
    enabled: !!projectId,
  });
}

export function useIssueDetails(issueId: string | null) {
  return useQuery({
    queryKey: queryKeys.issueDetails(issueId ?? ""),
    queryFn: () => issueApi.getDetails(issueId!),
    enabled: !!issueId,
  });
}

export function useSubIssues(parentId: string | null) {
  return useQuery({
    queryKey: queryKeys.subIssues(parentId ?? ""),
    queryFn: () => issueApi.getSubIssues(parentId!),
    enabled: !!parentId,
  });
}

export function useCreateIssue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, title, stateId, priority, parentId }: {
      projectId: string; title: string; stateId?: string; priority?: Priority; parentId?: string;
    }) => issueApi.create(projectId, title, stateId, priority, parentId),
    onSuccess: (issue) => {
      qc.invalidateQueries({ queryKey: queryKeys.issues(issue.projectId) });
      if (issue.parentId) qc.invalidateQueries({ queryKey: queryKeys.subIssues(issue.parentId) });
    },
  });
}

export function useUpdateIssue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (issue: Issue) => issueApi.update(issue),
    onSuccess: (issue) => {
      qc.invalidateQueries({ queryKey: queryKeys.issues(issue.projectId) });
      qc.invalidateQueries({ queryKey: queryKeys.issueDetails(issue.id) });
    },
  });
}

export function useUpdateIssueState() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ issueId, stateId }: { issueId: string; stateId: string }) =>
      issueApi.updateState(issueId, stateId),
    onSuccess: (issue) => {
      qc.invalidateQueries({ queryKey: queryKeys.issues(issue.projectId) });
      qc.invalidateQueries({ queryKey: queryKeys.issueDetails(issue.id) });
    },
  });
}

export function useUpdateIssuePriority() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ issueId, priority }: { issueId: string; priority: Priority }) =>
      issueApi.updatePriority(issueId, priority),
    onSuccess: (issue) => {
      qc.invalidateQueries({ queryKey: queryKeys.issues(issue.projectId) });
      qc.invalidateQueries({ queryKey: queryKeys.issueDetails(issue.id) });
    },
  });
}

export function useDeleteIssue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => issueApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["issues"] }),
  });
}

// ============================================
// CYCLE HOOKS
// ============================================

export function useCycles(projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.cycles(projectId ?? ""),
    queryFn: () => cycleApi.getByProject(projectId!),
    enabled: !!projectId,
  });
}

export function useCycleWithMeta(cycleId: string | null) {
  return useQuery({
    queryKey: queryKeys.cycleWithMeta(cycleId ?? ""),
    queryFn: () => cycleApi.getWithMeta(cycleId!),
    enabled: !!cycleId,
  });
}

export function useCycleIssues(cycleId: string | null) {
  return useQuery({
    queryKey: queryKeys.cycleIssues(cycleId ?? ""),
    queryFn: () => cycleApi.getIssues(cycleId!),
    enabled: !!cycleId,
  });
}

export function useCreateCycle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, name, description, startDate, endDate }: {
      projectId: string; name: string; description?: string; startDate?: number; endDate?: number;
    }) => cycleApi.create(projectId, name, description, startDate, endDate),
    onSuccess: (cycle) => qc.invalidateQueries({ queryKey: queryKeys.cycles(cycle.projectId) }),
  });
}

// ============================================
// MODULE HOOKS
// ============================================

export function useModules(projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.modules(projectId ?? ""),
    queryFn: () => moduleApi.getByProject(projectId!),
    enabled: !!projectId,
  });
}

export function useModuleWithMeta(moduleId: string | null) {
  return useQuery({
    queryKey: queryKeys.moduleWithMeta(moduleId ?? ""),
    queryFn: () => moduleApi.getWithMeta(moduleId!),
    enabled: !!moduleId,
  });
}

export function useCreateModule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, name, description }: {
      projectId: string; name: string; description?: string;
    }) => moduleApi.create(projectId, name, description),
    onSuccess: (mod) => qc.invalidateQueries({ queryKey: queryKeys.modules(mod.projectId) }),
  });
}

// ============================================
// PAGE HOOKS
// ============================================

export function usePages(projectId: string | null, parentId?: string) {
  return useQuery({
    queryKey: queryKeys.pages(projectId ?? "", parentId),
    queryFn: () => pageApi.getByProject(projectId!, parentId),
    enabled: !!projectId,
  });
}

export function usePage(id: string | null) {
  return useQuery({
    queryKey: queryKeys.page(id ?? ""),
    queryFn: () => pageApi.get(id!),
    enabled: !!id,
  });
}

export function usePageBacklinks(pageId: string | null) {
  return useQuery({
    queryKey: queryKeys.pageBacklinks(pageId ?? ""),
    queryFn: () => pageApi.getBacklinks(pageId!),
    enabled: !!pageId,
  });
}

export function useCreatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, title, parentId, icon }: {
      projectId: string; title: string; parentId?: string; icon?: string;
    }) => pageApi.create(projectId, title, parentId, icon),
    onSuccess: (page) => {
      qc.invalidateQueries({ queryKey: queryKeys.pages(page.projectId) });
      if (page.parentId) qc.invalidateQueries({ queryKey: queryKeys.pages(page.projectId, page.parentId) });
    },
  });
}

export function useUpdatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (page: Page) => pageApi.update(page),
    onSuccess: (page) => {
      qc.invalidateQueries({ queryKey: queryKeys.page(page.id) });
      qc.invalidateQueries({ queryKey: queryKeys.pages(page.projectId) });
    },
  });
}

export function useDeletePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pageApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pages"] }),
  });
}

// ============================================
// VIEW HOOKS
// ============================================

export function useViews(projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.views(projectId ?? ""),
    queryFn: () => viewApi.getByProject(projectId!),
    enabled: !!projectId,
  });
}
