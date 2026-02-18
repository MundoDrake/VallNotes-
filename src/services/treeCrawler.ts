import { scanApi, itemApi } from "./api";
import type { FileSystemNode, Workspace, Item } from "../types";
import { createFileSystemNode, getRelativePath } from "../types/workspace";

// Helper para determinar separador de caminho
const getSeparator = (path: string) => path.includes("\\") ? "\\" : "/";

/**
 * Scans a workspace by delegating to the Rust backend.
 * The backend scans the filesystem and updates the SQLite DB.
 * Then we fetch items from DB and reconstruct the FileSystemNode tree.
 * This ensures "Single Source of Truth" is the DB, populated by FS scan.
 */
export async function scanWorkspace(workspace: Workspace): Promise<FileSystemNode[]> {
  // const timerLabel = `[treeCrawler] scanWorkspace ${workspace.id}`;
  // console.time(timerLabel);

  try {
    // 1. Trigger Rust Scan (Updates SQLite items table from FS)
    await scanApi.scanWorkspace(workspace.id);

    // 2. Fetch Items from SQLite (Single Source of Truth)
    const items = await itemApi.getWorkspaceItems(workspace.id);

    // 3. Reconstruct Tree Structure in memory for UI
    const tree = buildTree(items, workspace);

    // console.timeEnd(timerLabel);
    return tree;
  } catch (error) {
    console.error("[treeCrawler] Scan error:", error);
    return [];
  }
}

function buildTree(items: Item[], workspace: Workspace): FileSystemNode[] {
  const separator = getSeparator(workspace.path);

  // Filter: apenas pastas (folders) na estrutura da sidebar
  // Arquivos nao devem aparecer na arvore de navegacao
  const filteredItems = items.filter(i => {
    const title = i.title || '';
    if (title.startsWith('.')) return false; // Hidden files
    if (i.type !== 'folder') return false; // Apenas pastas
    return true;
  });

  // Group children by parentId
  // WORKAROUND: Backend está enviando "undefined" ou "null" como string em vez de null
  const childrenMap = new Map<string | null, Item[]>();
  filteredItems.forEach(i => {
    // Normaliza parentId: string "undefined", "null" ou vazia vira null
    let pid: string | null = i.parentId;
    if (pid === 'undefined' || pid === '' || pid === 'null' || pid === undefined) {
      pid = null;
    }

    if (!childrenMap.has(pid)) childrenMap.set(pid, []);
    childrenMap.get(pid)!.push(i);
  });



  // Validar se title existe e sanitizar
  const getFileName = (item: Item): string => {
    const title = item.title || 'Untitled';
    if (item.type === 'file') {
      // Suporta tanto .md (novo) quanto .json (legado)
      if (!title.endsWith('.md') && !title.endsWith('.json')) {
        return `${title}.md`; // Default para novos arquivos: .md
      }
    }
    return title;
  };

  function convertItem(item: Item, parentPath: string): FileSystemNode {
    // Get _relativePath from properties if available
    const relativePath = (item.properties as any)?._relativePath;

    let absolutePath: string;
    let name = getFileName(item);

    if (relativePath) {
      // Use trusted relative path from backend
      const cleanBase = workspace.path.endsWith(separator) ? workspace.path.slice(0, -1) : workspace.path;
      absolutePath = `${cleanBase}${separator}${relativePath}`.replace(/\//g, separator).replace(/\\/g, separator);
      // Ensure name matches the end of relative path (truth source)
      const parts = relativePath.split(/[/\\]/);
      if (parts.length > 0) {
        name = parts[parts.length - 1];
      }
    } else {
      // Fallback: Construct absolute path manually (legacy/unscanned items)
      const cleanParent = parentPath.endsWith(separator) ? parentPath.slice(0, -1) : parentPath;
      absolutePath = `${cleanParent}${separator}${name}`;
    }

    // Cria o node usando o UUID do item como ID (não o path)
    // Isso é crucial para que childrenMap.get(item.id) funcione corretamente
    const node = createFileSystemNode(
      item.id,  // UUID do backend
      name,
      item.type as 'folder' | 'file',
      workspace.id,
      workspace.path
    );
    
    // Sobrescreve o path e relativePath para serem os caminhos reais
    node.path = absolutePath;
    node.relativePath = (item.properties as any)?._relativePath || getRelativePath(absolutePath, workspace.path);

    // Set folderType from item properties (semantic type system)
    if (item.type === 'folder') {
      const folderTypeFromProps = (item.properties as any)?._folderType;
      if (folderTypeFromProps && ['folder', 'project'].includes(folderTypeFromProps)) {
        node.folderType = folderTypeFromProps;
      } else if ((item.properties as any)?._hasFolderConfig) {
        // Fallback: if has config but no type, assume 'project' (backward compat)
        node.folderType = 'project';
      } else {
        node.folderType = 'folder';
      }
    }

    // Recursively add children if folder
    if (item.type === 'folder') {
      const children = childrenMap.get(item.id) || [];
      node.children = children
        .map(c => convertItem(c, absolutePath))
        .sort(sortNodes);
    }

    // Add metadata for file (extracted from DB item properties)
    if (item.type === 'file') {
      node.noteMeta = {
        title: item.title || name.replace('.json', '').replace('.md', ''),
        updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : new Date().toISOString(),
        blockCount: 0 // TODO: Add column for block_count in items table or extract from content
      };
    }

    return node;
  }

  // Process root items (parentId is null)
  const rootItems = childrenMap.get(null) || [];

  return rootItems
    .map(i => convertItem(i, workspace.path))
    .sort(sortNodes);
}

function sortNodes(a: FileSystemNode, b: FileSystemNode): number {
  // Folders first
  if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
  // Alphabetical
  return a.name.localeCompare(b.name);
}
