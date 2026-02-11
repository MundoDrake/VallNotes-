import { readDir, readTextFile, exists } from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import type { FileCacheEntry } from "../types";
import { getWorkspace } from "./database";

/**
 * Busca arquivos por parent_path (para Data Views)
 * VERSÃO SIMPLIFICADA: Lê diretamente do sistema de arquivos
 */
export async function getFilesByParentPath(
  workspaceId: string,
  parentPath: string | null
): Promise<FileCacheEntry[]> {
  console.log("[fileUtils] getFilesByParentPath:", workspaceId, parentPath);

  try {
    // Busca o workspace
    const workspace = await getWorkspace(workspaceId);
    if (!workspace) {
      console.warn("[fileUtils] Workspace não encontrado:", workspaceId);
      return [];
    }

    // Constrói caminho completo da pasta
    const targetPath = parentPath
      ? await join(workspace.path, parentPath)
      : workspace.path;

    // Verifica se pasta existe
    if (!(await exists(targetPath))) {
      console.warn("[fileUtils] Pasta não existe:", targetPath);
      return [];
    }

    // Lê arquivos da pasta
    const entries = await readDir(targetPath);
    const files: FileCacheEntry[] = [];

    for (const entry of entries) {
      // Ignora pastas e arquivos não-json
      if (entry.isDirectory || !entry.name.endsWith(".json")) {
        continue;
      }

      const filePath = await join(targetPath, entry.name);

      try {
        // Lê e parseia o arquivo
        const content = await readTextFile(filePath);
        const data = JSON.parse(content);

        // Extrai propriedades
        const properties = data.properties || [];
        const statusProp = properties.find((p: any) => p.propertyId === "status");
        const priorityProp = properties.find((p: any) => p.propertyId === "priority");
        const dueDateProp = properties.find((p: any) => p.propertyId === "due_date");

        files.push({
          id: filePath,
          workspaceId: workspace.id,
          parentPath: parentPath,
          name: entry.name,
          type: "file",
          title: data.title || entry.name.replace(".json", ""),
          updatedAt: data.updatedAt || new Date().toISOString(),
          cachedAt: new Date().toISOString(),
          status: statusProp?.value || null,
          priority: priorityProp?.value || null,
          dueDate: dueDateProp?.value || null,
          propertiesJson: JSON.stringify(properties),
        });
      } catch (err) {
        console.warn("[fileUtils] Erro ao ler arquivo:", filePath, err);
      }
    }

    // Ordena por nome
    files.sort((a, b) => a.name.localeCompare(b.name));

    console.log("[fileUtils] Arquivos encontrados:", files.length);
    return files;
  } catch (error) {
    console.error("[fileUtils] Erro em getFilesByParentPath:", error);
    return [];
  }
}
