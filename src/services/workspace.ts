import { open } from "@tauri-apps/plugin-dialog";
import {
  addWorkspace,
  getWorkspaces,
  updateWorkspaceOrder,
  deleteWorkspace,
  getWorkspace,
  updateWorkspaceName,
} from "./database";
import type { Workspace } from "../types";
import { createWorkspace } from "../types/workspace";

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

/**
 * Cria um novo workspace a partir de uma pasta selecionada
 */
export async function createNewWorkspace(
  name: string,
  path: string
): Promise<Workspace> {
  // Obtém ordem atual (próximo número disponível)
  const existingWorkspaces = await getWorkspaces();
  const order = existingWorkspaces.length;

  // Cria workspace
  const workspace = createWorkspace(name, path, order);

  // Salva no banco
  await addWorkspace(workspace);

  return workspace;
}

/**
 * Migra dados legados (vault_path) para novo sistema
 * Deve ser chamado na inicialização do app
 */
export async function initializeWorkspaces(): Promise<Workspace[]> {
  // TODO: Migração legada desabilitada (usa plugin SQL)
  // await migrateLegacyVault();

  // Retorna todos os workspaces
  return getWorkspaces();
}

// ============================================
// OPERAÇÕES CRUD
// ============================================

/**
 * Lista todos os workspaces
 */
export async function listWorkspaces(): Promise<Workspace[]> {
  return getWorkspaces();
}

/**
 * Obtém um workspace específico
 */
export async function getWorkspaceById(id: string): Promise<Workspace | null> {
  return getWorkspace(id);
}

/**
 * Renomeia um workspace
 */
export async function renameWorkspace(id: string, newName: string): Promise<void> {
  await updateWorkspaceName(id, newName);
}

/**
 * Remove um workspace
 */
export async function removeWorkspace(id: string): Promise<void> {
  await deleteWorkspace(id);

  // Reordena workspaces restantes
  const remaining = await getWorkspaces();
  for (let i = 0; i < remaining.length; i++) {
    await updateWorkspaceOrder(remaining[i].id, i);
  }
}

/**
 * Reordena workspaces
 */
export async function reorderWorkspaces(workspaceIds: string[]): Promise<void> {
  for (let i = 0; i < workspaceIds.length; i++) {
    await updateWorkspaceOrder(workspaceIds[i], i);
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
