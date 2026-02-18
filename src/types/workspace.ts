import { z } from "zod";

// ============================================
// SCHEMAS ZOD - VALIDAÇÃO RUNTIME
// ============================================

export const WorkspaceIdSchema = z.string().uuid();

export const WorkspaceSchema = z.object({
  id: WorkspaceIdSchema,
  name: z.string().min(1).max(100),
  path: z.string().min(1),
  order: z.number().int().min(0).default(0),
  createdAt: z.string().datetime(),
});

export const FileSystemNodeTypeSchema = z.enum(["folder", "file"]);

// ============================================
// TIPOS PRIMITIVOS
// ============================================

export type WorkspaceId = string;
export type FileSystemNodeType = "folder" | "file";

// ============================================
// INTERFACES TYPESCRIPT
// ============================================

export interface Workspace {
  id: WorkspaceId;
  name: string;
  path: string; // Caminho absoluto no sistema de arquivos
  order: number; // Ordem de exibição na sidebar
  createdAt: string; // ISO 8601
}

export interface FileSystemNode {
  id: string; // Caminho absoluto (único)
  name: string; // Nome do arquivo/pasta
  type: FileSystemNodeType;
  path: string; // Caminho absoluto
  relativePath: string; // Caminho relativo ao workspace
  workspaceId: WorkspaceId;
  children?: FileSystemNode[]; // Apenas para folders
  noteMeta?: {
    // Apenas para arquivos .json
    title: string;
    updatedAt: string;
    blockCount: number;
  };
  isExpanded?: boolean; // Estado UI (não persistido no FS)
  folderType?: 'folder' | 'project'; // Tipo semântico da pasta
}

// Cache do file_system para busca rápida
export interface FileCacheEntry {
  id: string; // path absoluto
  workspaceId: WorkspaceId;
  parentPath: string | null; // path do pai (null se raiz)
  name: string;
  type: FileSystemNodeType;
  title: string | null; // para arquivos .json
  updatedAt: string | null;
  cachedAt: string;
  // Colunas de propriedades para Data Views (Fase 2)
  status?: string | null;
  priority?: string | null;
  dueDate?: string | null;
  propertiesJson?: string | null; // JSON completo das propriedades
}

// ============================================
// TIPOS PARA ROTEAMENTO
// ============================================

export interface FileRouteParams {
  workspaceId: string;
  encodedPath: string; // relativePath codificado para URL
}

// ============================================
// FUNÇÕES DE VALIDAÇÃO
// ============================================

export function validateWorkspace(data: unknown): Workspace | null {
  try {
    return WorkspaceSchema.parse(data);
  } catch (error) {
    console.error("Invalid workspace data:", error);
    return null;
  }
}

// ============================================
// HELPERS
// ============================================

export function encodeFilePath(relativePath: string): string {
  return encodeURIComponent(relativePath);
}

export function decodeFilePath(encodedPath: string): string {
  return decodeURIComponent(encodedPath);
}

export function getRelativePath(absolutePath: string, workspacePath: string): string {
  // Remove o caminho do workspace do início do caminho absoluto
  if (absolutePath.startsWith(workspacePath)) {
    let relative = absolutePath.slice(workspacePath.length);
    // Remove barra inicial se existir
    if (relative.startsWith("/") || relative.startsWith("\\")) {
      relative = relative.slice(1);
    }
    return relative;
  }
  return absolutePath;
}

export function getParentPath(absolutePath: string): string | null {
  const lastSlash = absolutePath.lastIndexOf("/");
  const lastBackslash = absolutePath.lastIndexOf("\\");
  const lastSeparator = Math.max(lastSlash, lastBackslash);

  if (lastSeparator <= 0) return null;
  return absolutePath.slice(0, lastSeparator);
}

export function shouldIgnoreFile(name: string): boolean {
  const ignoredPatterns = [
    ".git",
    ".DS_Store",
    ".notion-md",
    "desktop.ini",
    "Thumbs.db",
    ".idea",
    ".vscode",
    "node_modules",
    "target", // Rust build
    "dist",
    "build",
  ];

  return ignoredPatterns.some(
    (pattern) =>
      name === pattern ||
      name.startsWith(".") || // Arquivos/pastas ocultos
      name.startsWith("~") || // Arquivos temporários
      name.endsWith("~") ||
      name.endsWith(".tmp")
  );
}

// ============================================
// FACTORIES
// ============================================

export function createWorkspace(name: string, path: string, order: number = 0): Workspace {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    path,
    order,
    createdAt: now,
  };
}

export function createFileSystemNode(
  absolutePath: string,
  name: string,
  type: FileSystemNodeType,
  workspaceId: WorkspaceId,
  workspacePath: string
): FileSystemNode {
  return {
    id: absolutePath,
    name,
    type,
    path: absolutePath,
    relativePath: getRelativePath(absolutePath, workspacePath),
    workspaceId,
    children: type === "folder" ? [] : undefined,
  };
}
