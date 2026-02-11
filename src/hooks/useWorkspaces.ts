import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listWorkspaces,
  createNewWorkspace,
  removeWorkspace,
  renameWorkspace,
  selectWorkspaceFolder,
} from "../services/workspace";
import { scanWorkspace, reconcileWorkspace } from "../services/treeCrawler";
import type { Workspace } from "../types";

// ============================================
// QUERY KEYS
// ============================================

const workspaceKeys = {
  all: ["workspaces"] as const,
  list: () => [...workspaceKeys.all, "list"] as const,
  detail: (id: string) => [...workspaceKeys.all, "detail", id] as const,
  structure: (id: string) => [...workspaceKeys.all, "structure", id] as const,
};

// ============================================
// HOOK: LISTAR WORKSPACES
// ============================================

export function useWorkspaces() {
  return useQuery({
    queryKey: workspaceKeys.list(),
    queryFn: listWorkspaces,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

// ============================================
// HOOK: OBTER ESTRUTURA DE WORKSPACE
// ============================================

export function useWorkspaceStructure(workspaceId: string | null) {
  return useQuery({
    queryKey: workspaceKeys.structure(workspaceId || ""),
    queryFn: async () => {
      if (!workspaceId) return null;
      
      const workspaces = await listWorkspaces();
      const workspace = workspaces.find((w) => w.id === workspaceId);
      if (!workspace) return null;

      return scanWorkspace(workspace);
    },
    enabled: !!workspaceId,
    staleTime: 30 * 1000, // 30 segundos
  });
}

// ============================================
// MUTATION: CRIAR WORKSPACE
// ============================================

export function useCreateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, path }: { name: string; path: string }) => {
      return createNewWorkspace(name, path);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workspaceKeys.list() });
    },
  });
}

// ============================================
// MUTATION: REMOVER WORKSPACE
// ============================================

export function useRemoveWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (workspaceId: string) => {
      await removeWorkspace(workspaceId);
      return workspaceId;
    },
    onSuccess: (workspaceId) => {
      queryClient.invalidateQueries({ queryKey: workspaceKeys.list() });
      queryClient.removeQueries({ queryKey: workspaceKeys.structure(workspaceId) });
    },
  });
}

// ============================================
// MUTATION: RENOMEAR WORKSPACE
// ============================================

export function useRenameWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workspaceId, newName }: { workspaceId: string; newName: string }) => {
      await renameWorkspace(workspaceId, newName);
      return { workspaceId, newName };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workspaceKeys.list() });
    },
  });
}

// ============================================
// MUTATION: ESCANEAR WORKSPACE
// ============================================

export function useScanWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (workspace: Workspace) => {
      return scanWorkspace(workspace);
    },
    onSuccess: (_, workspace) => {
      queryClient.setQueryData(
        workspaceKeys.structure(workspace.id),
        (_) => scanWorkspace(workspace)
      );
    },
  });
}

// ============================================
// MUTATION: RECONCILIAR WORKSPACE
// ============================================

export function useReconcileWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (workspace: Workspace) => {
      return reconcileWorkspace(workspace);
    },
    onSuccess: (_, workspace) => {
      queryClient.invalidateQueries({ queryKey: workspaceKeys.structure(workspace.id) });
    },
  });
}

// ============================================
// HOOK: SELECIONAR PASTA (UI)
// ============================================

export function useSelectWorkspaceFolder() {
  return useMutation({
    mutationFn: selectWorkspaceFolder,
  });
}
