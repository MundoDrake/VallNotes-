import { join } from "@tauri-apps/api/path";
import { mkdir, writeTextFile, exists } from "@tauri-apps/plugin-fs";
import { addWorkspace } from "./database";
import { createWorkspace } from "../types/workspace";
import type { Workspace } from "../types";

/**
 * Gera o próximo nome disponível para workspace
 * Workspace, Workspace-2, Workspace-3, etc.
 */
export async function getNextWorkspaceName(
  basePath: string
): Promise<string> {
  const existingWorkspaces = await getExistingWorkspaces(basePath);
  const existingNames = existingWorkspaces.map((w) => w.name);

  let counter = 1;
  let name = "Workspace";

  while (existingNames.includes(name)) {
    counter++;
    name = `Workspace-${counter}`;
  }

  return name;
}

/**
 * Lista workspaces existentes na pasta base
 */
async function getExistingWorkspaces(
  basePath: string
): Promise<Array<{ name: string; path: string }>> {
  try {
    const { readDir } = await import("@tauri-apps/plugin-fs");
    const entries = await readDir(basePath);

    const workspaces: Array<{ name: string; path: string }> = [];

    for (const entry of entries) {
      if (entry.isDirectory) {
        workspaces.push({
          name: entry.name,
          path: await join(basePath, entry.name),
        });
      }
    }

    return workspaces;
  } catch {
    return [];
  }
}

/**
 * Cria um novo workspace automaticamente
 * Cria estrutura: pasta workspace/nova pasta/ + nova nota.json
 */
export async function createWorkspaceAuto(
  basePath: string
): Promise<Workspace> {
  // Gera nome único
  const workspaceName = await getNextWorkspaceName(basePath);
  const workspacePath = await join(basePath, workspaceName);

  // Verifica se já existe (segurança extra)
  const pathExists = await exists(workspacePath);
  if (pathExists) {
    throw new Error(`Workspace "${workspaceName}" já existe`);
  }

  // Cria pasta do workspace
  await mkdir(workspacePath, { recursive: true });

  // Cria subpasta "nova pasta"
  const subFolderPath = await join(workspacePath, "nova pasta");
  await mkdir(subFolderPath, { recursive: true });

  // Cria nota inicial "nova nota.json"
  const notePath = await join(workspacePath, "nova nota.json");
  const noteContent = {
    id: crypto.randomUUID(),
    title: "nova nota",
    blocks: [
      {
        id: crypto.randomUUID(),
        type: "paragraph",
        props: {
          textAlignment: "left",
          backgroundColor: "default",
          textColor: "default",
        },
        content: [],
      },
    ],
    properties: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: "2.0",
  };

  await writeTextFile(notePath, JSON.stringify(noteContent, null, 2));

  // Cria workspace no banco de dados
  const existingWorkspaces = await getExistingWorkspaces(basePath);
  const order = existingWorkspaces.length; // Próximo número disponível

  console.log("[workspaceManager] Criando workspace:", {
    workspaceName,
    workspacePath,
    order,
    existingCount: existingWorkspaces.length
  });

  const workspace = createWorkspace(workspaceName, workspacePath, order);
  
  console.log("[workspaceManager] Objeto workspace criado:", workspace);
  
  await addWorkspace(workspace);
  
  console.log("[workspaceManager] Workspace adicionado com sucesso!");

  return workspace;
}

/**
 * Verifica se uma pasta base é válida
 */
export async function isValidBasePath(path: string): Promise<boolean> {
  try {
    const pathExists = await exists(path);
    return pathExists;
  } catch {
    return false;
  }
}
