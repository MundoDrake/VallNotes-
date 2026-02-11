import Database from "@tauri-apps/plugin-sql";
import type { NoteId, NoteMeta, CacheEntry, Workspace, FileCacheEntry } from "../types";

// ============================================
// CONFIGURAÇÕES
// ============================================

const DB_NAME = "sqlite:notionmd.db";

// Singleton do database
let dbInstance: Database | null = null;

// ============================================
// INICIALIZAÇÃO
// ============================================

/**
 * Obtém ou cria instância do database
 */
export async function getDatabase(): Promise<Database> {
  if (!dbInstance) {
    dbInstance = await Database.load(DB_NAME);
    await initializeSchema();
    await runMigrations();
  }
  return dbInstance;
}

/**
 * Verifica se a tabela file_cache precisa ser recriada (colunas faltando)
 */
async function checkIfTableNeedsRecreate(db: Database): Promise<boolean> {
  try {
    const tableInfo = await db.select<Array<{ name: string }>>(
      "PRAGMA table_info(file_cache)"
    );
    
    if (tableInfo.length === 0) {
      return false; // Tabela não existe, será criada normalmente
    }
    
    const existingColumns = new Set(tableInfo.map(col => col.name));
    const requiredColumns = ['status', 'priority', 'due_date', 'properties_json'];
    const missingColumns = requiredColumns.filter(col => !existingColumns.has(col));
    
    if (missingColumns.length > 0) {
      console.log('[database] Colunas faltando na tabela file_cache:', missingColumns.join(', '));
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('[database] Erro ao verificar tabela:', error);
    return false;
  }
}

/**
 * Inicializa schema do SQLite
 */
async function initializeSchema(): Promise<void> {
  const db = await getDatabase();

  // Tabela de cache de notas
  await db.execute(`
    CREATE TABLE IF NOT EXISTS notes_cache (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      block_count INTEGER DEFAULT 0,
      file_hash TEXT,
      file_size INTEGER,
      cached_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela de configurações
  await db.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela de metadata do cache
  await db.execute(`
    CREATE TABLE IF NOT EXISTS cache_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  // Índices para performance
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_notes_cache_updated 
    ON notes_cache(updated_at DESC)
  `);

  // ============================================
  // TABELAS DE WORKSPACE (Multi-Workspace)
  // ============================================

  // Tabela de workspaces
  await db.execute(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      path TEXT NOT NULL UNIQUE,
      order_index INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Verifica se precisa recriar a tabela file_cache (colunas faltando)
  const needsRecreate = await checkIfTableNeedsRecreate(db);
  
  if (needsRecreate) {
    console.log('[database] Recriando tabela file_cache com novas colunas...');
    await db.execute(`DROP TABLE IF EXISTS file_cache`);
    await db.execute(`DROP INDEX IF EXISTS idx_file_cache_workspace`);
    await db.execute(`DROP INDEX IF EXISTS idx_file_cache_parent`);
    await db.execute(`DROP INDEX IF EXISTS idx_file_cache_type`);
    await db.execute(`DROP INDEX IF EXISTS idx_file_cache_status`);
    await db.execute(`DROP INDEX IF EXISTS idx_file_cache_priority`);
    await db.execute(`DROP INDEX IF EXISTS idx_file_cache_due_date`);
  }

  // Tabela de cache de arquivos (para busca rápida)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS file_cache (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      parent_path TEXT,
      name TEXT NOT NULL,
      type TEXT CHECK(type IN ('folder', 'file')),
      title TEXT,
      updated_at TEXT,
      cached_at TEXT DEFAULT CURRENT_TIMESTAMP,
      -- Colunas de propriedades para Data Views (Fase 2)
      status TEXT,
      priority TEXT,
      due_date TEXT,
      properties_json TEXT,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
    )
  `);

  // Índices para file_cache
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_file_cache_workspace 
    ON file_cache(workspace_id)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_file_cache_parent 
    ON file_cache(parent_path)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_file_cache_type 
    ON file_cache(type)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_file_cache_status 
    ON file_cache(status)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_file_cache_priority 
    ON file_cache(priority)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_file_cache_due_date 
    ON file_cache(due_date)
  `);

  // ============================================
  // TABELA DE PASTAS FAVORITAS
  // ============================================

  await db.execute(`
    CREATE TABLE IF NOT EXISTS favorite_folders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      path TEXT NOT NULL UNIQUE,
      order_index INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

/**
 * Executa migrations para adicionar colunas que podem estar faltando
 */
async function runMigrations(): Promise<void> {
  const db = await getDatabase();

  try {
    console.log('[database] Iniciando migrations...');

    // Verifica se as colunas de propriedades existem na tabela file_cache
    const tableInfo = await db.select<Array<{ name: string }>>(
      "PRAGMA table_info(file_cache)"
    );

    console.log('[database] Colunas existentes:', tableInfo.map(col => col.name).join(', '));

    const existingColumns = new Set(tableInfo.map(col => col.name));

    // Adiciona colunas que estão faltando
    if (!existingColumns.has('status')) {
      console.log('[database] Adicionando coluna status...');
      await db.execute(`ALTER TABLE file_cache ADD COLUMN status TEXT`);
      console.log('[database] ✓ Coluna status adicionada');
    } else {
      console.log('[database] ✓ Coluna status já existe');
    }

    if (!existingColumns.has('priority')) {
      console.log('[database] Adicionando coluna priority...');
      await db.execute(`ALTER TABLE file_cache ADD COLUMN priority TEXT`);
      console.log('[database] ✓ Coluna priority adicionada');
    } else {
      console.log('[database] ✓ Coluna priority já existe');
    }

    if (!existingColumns.has('due_date')) {
      console.log('[database] Adicionando coluna due_date...');
      await db.execute(`ALTER TABLE file_cache ADD COLUMN due_date TEXT`);
      console.log('[database] ✓ Coluna due_date adicionada');
    } else {
      console.log('[database] ✓ Coluna due_date já existe');
    }

    if (!existingColumns.has('properties_json')) {
      console.log('[database] Adicionando coluna properties_json...');
      await db.execute(`ALTER TABLE file_cache ADD COLUMN properties_json TEXT`);
      console.log('[database] ✓ Coluna properties_json adicionada');
    } else {
      console.log('[database] ✓ Coluna properties_json já existe');
    }

    console.log('[database] ✓ Migrations concluídas com sucesso');
  } catch (error) {
    console.error('[database] ✗ Erro ao executar migrations:', error);
    // Não lança erro para não quebrar a inicialização, mas loga o erro completo
    if (error instanceof Error) {
      console.error('[database] Stack trace:', error.stack);
    }
  }
}

// ============================================
// OPERAÇÕES DE CACHE
// ============================================

/**
 * Atualiza ou insere uma nota no cache
 */
export async function upsertNoteCache(meta: NoteMeta): Promise<void> {
  const db = await getDatabase();

  await db.execute(
    `
    INSERT INTO notes_cache (id, title, updated_at, block_count, file_hash, file_size, cached_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      updated_at = excluded.updated_at,
      block_count = excluded.block_count,
      file_hash = excluded.file_hash,
      file_size = excluded.file_size,
      cached_at = excluded.cached_at
  `,
    [meta.id, meta.title, meta.updatedAt, meta.blockCount, meta.fileHash || null, meta.fileSize || null]
  );
}

/**
 * Remove uma nota do cache
 */
export async function removeNoteCache(noteId: NoteId): Promise<void> {
  const db = await getDatabase();
  await db.execute("DELETE FROM notes_cache WHERE id = ?", [noteId]);
}

/**
 * Obtém todas as notas do cache
 */
export async function getCachedNotes(): Promise<CacheEntry[]> {
  const db = await getDatabase();

  const result = await db.select<
    Array<{
      id: string;
      title: string;
      updated_at: string;
      block_count: number;
      file_hash: string | null;
      file_size: number | null;
    }>
  >("SELECT * FROM notes_cache ORDER BY updated_at DESC");

  return result.map((row) => ({
    noteId: row.id,
    title: row.title,
    updatedAt: row.updated_at,
    blockCount: row.block_count,
    fileHash: row.file_hash || undefined,
    fileSize: row.file_size || undefined,
  }));
}

/**
 * Obtém uma nota específica do cache
 */
export async function getCachedNote(noteId: NoteId): Promise<CacheEntry | null> {
  const db = await getDatabase();

  const result = await db.select<
    Array<{
      id: string;
      title: string;
      updated_at: string;
      block_count: number;
      file_hash: string | null;
      file_size: number | null;
    }>
  >("SELECT * FROM notes_cache WHERE id = ?", [noteId]);

  if (result.length === 0) return null;

  const row = result[0];
  return {
    noteId: row.id,
    title: row.title,
    updatedAt: row.updated_at,
    blockCount: row.block_count,
    fileHash: row.file_hash || undefined,
    fileSize: row.file_size || undefined,
  };
}

/**
 * Limpa todo o cache
 */
export async function clearCache(): Promise<void> {
  const db = await getDatabase();
  await db.execute("DELETE FROM notes_cache");
  await db.execute("DELETE FROM cache_metadata");
}

// ============================================
// METADATA DO CACHE
// ============================================

/**
 * Obtém metadata do cache (ex: último scan)
 */
export async function getCacheMetadata(key: string): Promise<string | null> {
  const db = await getDatabase();
  const result = await db.select<Array<{ value: string }>>(
    "SELECT value FROM cache_metadata WHERE key = ?",
    [key]
  );
  return result.length > 0 ? result[0].value : null;
}

/**
 * Define metadata do cache
 */
export async function setCacheMetadata(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.execute(
    `
    INSERT INTO cache_metadata (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value
  `,
    [key, value]
  );
}

/**
 * Obtém timestamp do último scan
 */
export async function getLastScanTime(): Promise<Date | null> {
  const value = await getCacheMetadata("last_scan");
  return value ? new Date(value) : null;
}

/**
 * Define timestamp do último scan
 */
export async function setLastScanTime(date: Date): Promise<void> {
  await setCacheMetadata("last_scan", date.toISOString());
}

// ============================================
// CONFIGURAÇÕES
// ============================================

/**
 * Obtém configuração
 */
export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const result = await db.select<Array<{ value: string }>>(
    "SELECT value FROM settings WHERE key = ?",
    [key]
  );
  return result.length > 0 ? result[0].value : null;
}

/**
 * Define configuração
 */
export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.execute(
    `
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `,
    [key, value]
  );
}

/**
 * Obtém caminho do vault
 */
export async function getVaultPath(): Promise<string | null> {
  return getSetting("vault_path");
}

/**
 * Define caminho do vault
 */
export async function setVaultPath(path: string): Promise<void> {
  await setSetting("vault_path", path);
}

// ============================================
// OPERAÇÕES DE WORKSPACE
// ============================================

/**
 * Adiciona um novo workspace
 */
// STORAGE KEYS
const WORKSPACE_STORAGE_KEY = "notionmd-workspaces";
const FAVORITE_STORAGE_KEY = "notionmd-favorites";

// Helper functions for localStorage
function getStoredWorkspaces(): Workspace[] {
  try {
    const stored = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function setStoredWorkspaces(workspaces: Workspace[]) {
  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(workspaces));
}

function getStoredFavorites(): FavoriteFolder[] {
  try {
    const stored = localStorage.getItem(FAVORITE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function setStoredFavorites(folders: FavoriteFolder[]) {
  localStorage.setItem(FAVORITE_STORAGE_KEY, JSON.stringify(folders));
}

export async function addWorkspace(workspace: Workspace): Promise<void> {
  // Use localStorage instead of SQL
  console.log("[database] Adicionando workspace:", workspace);
  const workspaces = getStoredWorkspaces();
  console.log("[database] Workspaces existentes:", workspaces.length);
  workspaces.push(workspace);
  setStoredWorkspaces(workspaces);
  console.log("[database] Workspace salvo no localStorage!");
}

/**
 * Obtém todos os workspaces ordenados
 */
export async function getWorkspaces(): Promise<Workspace[]> {
  // Use localStorage instead of SQL
  const workspaces = getStoredWorkspaces();
  console.log("[database] getWorkspaces retornou:", workspaces.length, "workspaces");
  return workspaces;
}

/**
 * Atualiza a ordem dos workspaces (localStorage)
 */
export async function updateWorkspaceOrder(workspaceId: string, newOrder: number): Promise<void> {
  const workspaces = getStoredWorkspaces();
  const workspace = workspaces.find((w) => w.id === workspaceId);
  if (workspace) {
    workspace.order = newOrder;
    setStoredWorkspaces(workspaces);
    console.log("[database] Ordem do workspace atualizada:", workspaceId, "->", newOrder);
  }
}

/**
 * Remove um workspace (localStorage)
 */
export async function deleteWorkspace(workspaceId: string): Promise<void> {
  const workspaces = getStoredWorkspaces();
  const filtered = workspaces.filter((w) => w.id !== workspaceId);
  setStoredWorkspaces(filtered);
  console.log("[database] Workspace deletado:", workspaceId);
}

/**
 * Obtém um workspace específico (localStorage)
 */
export async function getWorkspace(workspaceId: string): Promise<Workspace | null> {
  const workspaces = getStoredWorkspaces();
  const workspace = workspaces.find((w) => w.id === workspaceId);
  console.log("[database] getWorkspace:", workspaceId, workspace ? "encontrado" : "não encontrado");
  return workspace || null;
}

/**
 * Atualiza o nome de um workspace (localStorage)
 */
export async function updateWorkspaceName(workspaceId: string, newName: string): Promise<void> {
  const workspaces = getStoredWorkspaces();
  const workspace = workspaces.find((w) => w.id === workspaceId);
  if (workspace) {
    workspace.name = newName;
    setStoredWorkspaces(workspaces);
    console.log("[database] Nome do workspace atualizado:", workspaceId, "->", newName);
  }
}

// ============================================
// OPERAÇÕES DE FILE CACHE
// ============================================

/**
 * Insere ou atualiza um arquivo/pasta no cache (com propriedades)
 */
export async function upsertFileCache(entry: FileCacheEntry): Promise<void> {
  const db = await getDatabase();
  
  await db.execute(
    `
    INSERT INTO file_cache (
      id, workspace_id, parent_path, name, type, title, updated_at, cached_at,
      status, priority, due_date, properties_json
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      type = excluded.type,
      title = excluded.title,
      updated_at = excluded.updated_at,
      cached_at = excluded.cached_at,
      status = excluded.status,
      priority = excluded.priority,
      due_date = excluded.due_date,
      properties_json = excluded.properties_json
  `,
    [
      entry.id,
      entry.workspaceId,
      entry.parentPath,
      entry.name,
      entry.type,
      entry.title,
      entry.updatedAt,
      entry.status || null,
      entry.priority || null,
      entry.dueDate || null,
      entry.propertiesJson || null,
    ]
  );
}

/**
 * Remove um arquivo/pasta do cache
 */
export async function removeFileCache(filePath: string): Promise<void> {
  const db = await getDatabase();
  await db.execute("DELETE FROM file_cache WHERE id = ?", [filePath]);
}

/**
 * Obtém todos os arquivos de um workspace
 */
export async function getFilesByWorkspace(workspaceId: string): Promise<FileCacheEntry[]> {
  const db = await getDatabase();
  
  const result = await db.select<
    Array<{
      id: string;
      workspace_id: string;
      parent_path: string | null;
      name: string;
      type: "folder" | "file";
      title: string | null;
      updated_at: string | null;
      cached_at: string;
      status: string | null;
      priority: string | null;
      due_date: string | null;
      properties_json: string | null;
    }>
  >("SELECT * FROM file_cache WHERE workspace_id = ? ORDER BY type DESC, name ASC", [workspaceId]);

  return result.map((row) => ({
    id: row.id,
    workspaceId: row.workspace_id,
    parentPath: row.parent_path,
    name: row.name,
    type: row.type,
    title: row.title,
    updatedAt: row.updated_at,
    cachedAt: row.cached_at,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    propertiesJson: row.properties_json,
  }));
}

/**
 * Busca arquivos por parent_path (para Data Views)
 * REEXPORTADO: Usa implementação em fileUtils.ts
 */
export { getFilesByParentPath } from "./fileUtils";

/**
 * Limpa o cache de arquivos de um workspace
 */
export async function clearFileCacheByWorkspace(workspaceId: string): Promise<void> {
  const db = await getDatabase();
  await db.execute("DELETE FROM file_cache WHERE workspace_id = ?", [workspaceId]);
}

/**
 * Limpa todo o cache de arquivos
 */
export async function clearAllFileCache(): Promise<void> {
  const db = await getDatabase();
  await db.execute("DELETE FROM file_cache");
}

/**
 * Busca arquivos por nome ou título
 */
export async function searchFiles(query: string): Promise<FileCacheEntry[]> {
  const db = await getDatabase();
  
  const result = await db.select<
    Array<{
      id: string;
      workspace_id: string;
      parent_path: string | null;
      name: string;
      type: "folder" | "file";
      title: string | null;
      updated_at: string | null;
      cached_at: string;
      status: string | null;
      priority: string | null;
      due_date: string | null;
      properties_json: string | null;
    }>
  >(
    `
    SELECT * FROM file_cache 
    WHERE name LIKE ? OR title LIKE ?
    ORDER BY type DESC, name ASC
  `,
    [`%${query}%`, `%${query}%`]
  );

  return result.map((row) => ({
    id: row.id,
    workspaceId: row.workspace_id,
    parentPath: row.parent_path,
    name: row.name,
    type: row.type,
    title: row.title,
    updatedAt: row.updated_at,
    cachedAt: row.cached_at,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    propertiesJson: row.properties_json,
  }));
}

// ============================================
// MIGRAÇÃO LEGADO -> MULTI-WORKSPACE
// ============================================

/**
 * Migra vault_path legado para novo sistema de workspaces
 * Retorna true se migração foi realizada
 */
export async function migrateLegacyVault(): Promise<boolean> {
  const db = await getDatabase();
  
  // Verifica se existe vault_path legado
  const legacyPath = await getVaultPath();
  if (!legacyPath) return false;
  
  // Verifica se já existem workspaces
  const existingWorkspaces = await getWorkspaces();
  if (existingWorkspaces.length > 0) {
    // Já migrado, apenas remove a configuração legada
    await db.execute("DELETE FROM settings WHERE key = 'vault_path'");
    return false;
  }
  
  // Cria workspace a partir do vault legado
  const workspace: Workspace = {
    id: crypto.randomUUID(),
    name: "Meu Vault",
    path: legacyPath,
    order: 0,
    createdAt: new Date().toISOString(),
  };
  
  await addWorkspace(workspace);
  
  // Remove configuração legada
  await db.execute("DELETE FROM settings WHERE key = 'vault_path'");
  
  return true;
}

// ============================================
// OPERAÇÕES DE PASTAS FAVORITAS
// ============================================

export interface FavoriteFolder {
  id: string;
  name: string;
  path: string;
  order: number;
  createdAt: string;
}

/**
 * Adiciona uma pasta aos favoritos
 */
export async function addFavoriteFolder(folder: FavoriteFolder): Promise<void> {
  // Use localStorage instead of SQL
  const folders = getStoredFavorites();
  folders.push(folder);
  setStoredFavorites(folders);
}

/**
 * Obtém todas as pastas favoritas ordenadas
 */
export async function getFavoriteFolders(): Promise<FavoriteFolder[]> {
  // Use localStorage instead of SQL
  return getStoredFavorites();
}

/**
 * Remove uma pasta dos favoritos
 */
export async function removeFavoriteFolder(folderId: string): Promise<void> {
  // Use localStorage instead of SQL
  const folders = getStoredFavorites();
  const filtered = folders.filter((f) => f.id !== folderId);
  setStoredFavorites(filtered);
}

/**
 * Verifica se um caminho já é favorito
 */
export async function isPathFavorite(path: string): Promise<boolean> {
  const db = await getDatabase();
  const result = await db.select<Array<{ count: number }>>(
    "SELECT COUNT(*) as count FROM favorite_folders WHERE path = ?",
    [path]
  );
  return result[0]?.count > 0;
}