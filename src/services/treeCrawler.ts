import { readDir, exists, readTextFile } from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import type { FileSystemNode, Workspace } from "../types";
import { shouldIgnoreFile, createFileSystemNode } from "../types/workspace";

// ============================================
// VARREDURA DE WORKSPACE (SEM CACHE SQL)
// ============================================

/**
 * Escaneia um workspace inteiro e retorna a estrutura de arquivos
 * AGORA: Sem cache SQL - escaneia sistema de arquivos diretamente
 */
export async function scanWorkspace(workspace: Workspace): Promise<FileSystemNode[]> {
  console.log("[treeCrawler] Iniciando scan do workspace:", workspace.name);
  
  // Escaneia diretório raiz
  const rootNodes = await scanDirectory(workspace.path, workspace.id, workspace.path);
  
  console.log("[treeCrawler] Scan completo. Nós encontrados:", rootNodes.length);
  
  // Ordena nós
  return sortNodes(rootNodes);
}

/**
 * Varredura recursiva de um diretório
 */
async function scanDirectory(
  dirPath: string,
  workspaceId: string,
  workspacePath: string
): Promise<FileSystemNode[]> {
  // Verifica se diretório existe
  if (!(await exists(dirPath))) {
    return [];
  }

  try {
    const entries = await readDir(dirPath);
    const nodes: FileSystemNode[] = [];

    for (const entry of entries) {
      // Ignora arquivos/pastas do sistema
      if (shouldIgnoreFile(entry.name)) {
        continue;
      }

      const absolutePath = await join(dirPath, entry.name);

      if (entry.isDirectory) {
        // É uma pasta
        const folderNode = createFileSystemNode(
          absolutePath,
          entry.name,
          "folder",
          workspaceId,
          workspacePath
        );

        // Escaneia recursivamente
        const children = await scanDirectory(absolutePath, workspaceId, workspacePath);
        folderNode.children = sortNodes(children);

        nodes.push(folderNode);
      } else if (entry.isFile && entry.name.endsWith(".json")) {
        // É um arquivo de nota
        const fileNode = createFileSystemNode(
          absolutePath,
          entry.name,
          "file",
          workspaceId,
          workspacePath
        );

        // Extrai metadados da nota
        const noteMeta = await extractNoteMeta(absolutePath);
        if (noteMeta) {
          fileNode.noteMeta = noteMeta;
        }

        nodes.push(fileNode);
      }
    }

    return nodes;
  } catch (error) {
    console.error(`[treeCrawler] Erro ao escanear ${dirPath}:`, error);
    return [];
  }
}

/**
 * Extrai metadados de um arquivo JSON de nota
 */
async function extractNoteMeta(filePath: string): Promise<{ 
  title: string; 
  updatedAt: string; 
  blockCount: number;
} | null> {
  try {
    const content = await readTextFile(filePath);
    const data = JSON.parse(content);

    if (data.title && data.updatedAt && Array.isArray(data.blocks)) {
      return {
        title: data.title,
        updatedAt: data.updatedAt,
        blockCount: data.blocks.length,
      };
    }
  } catch (error) {
    console.warn(`[treeCrawler] Falha ao extrair meta de ${filePath}:`, error);
  }

  return null;
}

/**
 * Ordena nós: pastas primeiro, depois arquivos, ambos alfabeticamente
 */
function sortNodes(nodes: FileSystemNode[]): FileSystemNode[] {
  return nodes.sort((a, b) => {
    // Pastas primeiro
    if (a.type === "folder" && b.type === "file") return -1;
    if (a.type === "file" && b.type === "folder") return 1;
    
    // Depois alfabeticamente
    return a.name.localeCompare(b.name);
  });
}

/**
 * Encontra um nó na árvore pelo caminho
 */
export function findNodeInTree(
  nodes: FileSystemNode[],
  path: string
): FileSystemNode | null {
  for (const node of nodes) {
    if (node.path === path) {
      return node;
    }
    
    if (node.children) {
      const found = findNodeInTree(node.children, path);
      if (found) return found;
    }
  }
  
  return null;
}

/**
 * Reconciliação simplificada (sem cache SQL)
 * Apenas re-escaneia o workspace
 */
export async function reconcileWorkspace(workspace: Workspace): Promise<{
  added: string[];
  removed: string[];
  modified: string[];
}> {
  console.log("[treeCrawler] Reconciliando workspace:", workspace.name);
  
  // Simplificado: apenas re-escaneia
  await scanWorkspace(workspace);
  
  return {
    added: [],
    removed: [],
    modified: [],
  };
}
