import { open } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import type { Workspace } from "../types";

// ============================================
// SELEÇÃO DE WORKSPACE
// ============================================

/**
 * Abre diálogo para selecionar pasta do workspace
 */
export async function selectWorkspaceFolder(): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
    title: "Selecionar Pasta do Workspace",
  });

  if (selected && typeof selected === "string") {
    return selected;
  }

  return null;
}

// ============================================
// CRUD — Backend-Driven (Rust / invoke)
// ============================================

/**
 * Cria um novo workspace no backend Rust e retorna o objeto criado
 */
export async function createNewWorkspace(
  name: string,
  path: string
): Promise<Workspace> {
  const existingWorkspaces = await getWorkspaces();
  const order = existingWorkspaces.length;

  const now = new Date().toISOString();
  const workspace: Workspace = {
    id: crypto.randomUUID(),
    name,
    path,
    orderIndex: order,
    createdAt: now,
    updatedAt: now,
  };

  await invoke("create_workspace", { workspace });
  return workspace;
}

/**
 * Inicializa workspaces — lê do backend Rust
 */
export async function initializeWorkspaces(): Promise<Workspace[]> {
  return getWorkspaces();
}

/**
 * Lista todos os workspaces do backend Rust
 */
export async function listWorkspaces(): Promise<Workspace[]> {
  return getWorkspaces();
}

/**
 * Lista todos os workspaces (Rust backend)
 */
export async function getWorkspaces(): Promise<Workspace[]> {
  return invoke<Workspace[]>("get_workspaces");
}

/**
 * Obtém um workspace específico por ID
 */
export async function getWorkspaceById(id: string): Promise<Workspace | null> {
  const workspaces = await getWorkspaces();
  return workspaces.find((w) => w.id === id) || null;
}

/**
 * Renomeia um workspace no backend Rust
 */
export async function renameWorkspace(id: string, newName: string): Promise<void> {
  await invoke("rename_workspace", { id, newName });
}

/**
 * Remove um workspace do backend Rust
 */
export async function removeWorkspace(id: string): Promise<void> {
  await invoke("delete_workspace", { id });
}

/**
 * Reordena workspaces
 */
export async function reorderWorkspaces(workspaceIds: string[]): Promise<void> {
  for (let i = 0; i < workspaceIds.length; i++) {
    await invoke("update_workspace_order", { id: workspaceIds[i], order: i });
  }
}

// ============================================
// VALIDAÇÃO
// ============================================

/**
 * Verifica se um caminho já está sendo usado por outro workspace
 */
export async function isPathInUse(path: string): Promise<boolean> {
  const workspaces = await getWorkspaces();
  return workspaces.some((w) => w.path === path);
}

/**
 * Verifica se existe pelo menos um workspace configurado
 */
export async function hasWorkspaces(): Promise<boolean> {
  const workspaces = await getWorkspaces();
  return workspaces.length > 0;
}
