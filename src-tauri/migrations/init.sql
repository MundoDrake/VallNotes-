-- ============================================
-- Notion-MD Database Schema v3.0
-- SQLite-only, FTS5 enabled, Foreign Keys
-- ============================================

-- Habilitar foreign keys
PRAGMA foreign_keys = ON;

-- ============================================
-- Tabela: workspaces
-- ============================================
CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    path TEXT NOT NULL UNIQUE,
    order_index INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
);

-- ============================================
-- Tabela: items (The Single Source of Truth)
-- ============================================
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    parent_id TEXT,
    
    -- Tipo do item
    type TEXT NOT NULL CHECK(type IN ('folder', 'file', 'database', 'task')),
    
    -- Metadados básicos
    title TEXT,
    
    -- Propriedades essenciais (colunas SQL para performance)
    status TEXT CHECK(status IN ('backlog', 'todo', 'in_progress', 'review', 'done', 'canceled', 'archived')),
    priority INTEGER CHECK(priority BETWEEN 1 AND 5), -- 1=Lowest, 5=Urgent
    due_date INTEGER, -- Unix timestamp (milliseconds)
    
    -- Propriedades customizadas (JSON para flexibilidade)
    properties JSON DEFAULT '{}',
    
    -- Timestamps
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    
    -- Constraints
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES items(id) ON DELETE CASCADE
);

-- ============================================
-- Tabela: item_content (Content do Editor)
-- ============================================
CREATE TABLE IF NOT EXISTS item_content (
    item_id TEXT PRIMARY KEY,
    content JSON NOT NULL, -- JSON do BlockNote/TipTap
    updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);

-- ============================================
-- Tabela: relations (Dependencies & Links)
-- ============================================
CREATE TABLE IF NOT EXISTS relations (
    source_id TEXT NOT NULL,
    target_id TEXT NOT NULL,
    relation_type TEXT NOT NULL DEFAULT 'mention' 
        CHECK(relation_type IN ('mention', 'blocks', 'blocked_by', 'relates_to', 'parent', 'child')),
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    
    PRIMARY KEY (source_id, target_id, relation_type),
    FOREIGN KEY (source_id) REFERENCES items(id) ON DELETE CASCADE,
    FOREIGN KEY (target_id) REFERENCES items(id) ON DELETE CASCADE
);

-- ============================================
-- FTS5 Virtual Table (Full-Text Search)
-- ============================================
CREATE VIRTUAL TABLE IF NOT EXISTS items_fts USING fts5(
    item_id UNINDEXED,  -- FK para items (não indexado no FTS)
    title,              -- Título do item
    content_text,       -- Texto extraído do content
    tokenize='porter unicode61 remove_diacritics 1'
);

-- ============================================
-- Índices Otimizados para Queries Frequentes
-- ============================================

-- Navegação hierárquica
CREATE INDEX IF NOT EXISTS idx_items_parent ON items(parent_id);
CREATE INDEX IF NOT EXISTS idx_items_workspace ON items(workspace_id);

-- Filtragem por tipo
CREATE INDEX IF NOT EXISTS idx_items_type ON items(type);

-- Propriedades essenciais (performance crítica)
CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
CREATE INDEX IF NOT EXISTS idx_items_priority ON items(priority);
CREATE INDEX IF NOT EXISTS idx_items_due_date ON items(due_date);

-- Índices compostos para queries comuns
CREATE INDEX IF NOT EXISTS idx_items_workspace_status ON items(workspace_id, status);
CREATE INDEX IF NOT EXISTS idx_items_workspace_priority ON items(workspace_id, priority);
CREATE INDEX IF NOT EXISTS idx_items_workspace_due ON items(workspace_id, due_date);
CREATE INDEX IF NOT EXISTS idx_items_parent_type ON items(parent_id, type);

-- Ordenação por data
CREATE INDEX IF NOT EXISTS idx_items_updated_desc ON items(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_created_desc ON items(created_at DESC);

-- Relations
CREATE INDEX IF NOT EXISTS idx_relations_target ON relations(target_id);
CREATE INDEX IF NOT EXISTS idx_relations_type ON relations(relation_type);

-- ============================================
-- Triggers para FTS5 (Sincronia Automática)
-- ============================================

-- Trigger: Inserir no FTS quando item é criado
CREATE TRIGGER IF NOT EXISTS items_fts_insert 
AFTER INSERT ON items
BEGIN
    INSERT INTO items_fts(item_id, title, content_text)
    VALUES (NEW.id, NEW.title, '');
END;

-- Trigger: Atualizar FTS quando título muda
CREATE TRIGGER IF NOT EXISTS items_fts_update_title
AFTER UPDATE OF title ON items
BEGIN
    UPDATE items_fts 
    SET title = NEW.title 
    WHERE item_id = NEW.id;
END;

-- Trigger: Remover do FTS quando item é deletado
CREATE TRIGGER IF NOT EXISTS items_fts_delete
AFTER DELETE ON items
BEGIN
    DELETE FROM items_fts WHERE item_id = OLD.id;
END;

-- Trigger: Atualizar FTS quando content muda
CREATE TRIGGER IF NOT EXISTS items_fts_content_update
AFTER UPDATE OF content ON item_content
BEGIN
    UPDATE items_fts 
    SET content_text = json_extract(NEW.content, '$.text')
    WHERE item_id = NEW.item_id;
END;

-- Trigger: Inserir no FTS quando content é criado
CREATE TRIGGER IF NOT EXISTS items_fts_content_insert
AFTER INSERT ON item_content
BEGIN
    UPDATE items_fts 
    SET content_text = json_extract(NEW.content, '$.text')
    WHERE item_id = NEW.item_id;
END;

-- Trigger: Atualizar updated_at automaticamente
CREATE TRIGGER IF NOT EXISTS items_update_timestamp
AFTER UPDATE ON items
BEGIN
    UPDATE items SET updated_at = (strftime('%s', 'now') * 1000)
    WHERE id = NEW.id;
END;

-- Trigger: Atualizar updated_at do content
CREATE TRIGGER IF NOT EXISTS item_content_update_timestamp
AFTER UPDATE ON item_content
BEGIN
    UPDATE item_content SET updated_at = (strftime('%s', 'now') * 1000)
    WHERE item_id = NEW.item_id;
END;

-- ============================================
-- Tabela: Migration Status
-- ============================================
CREATE TABLE IF NOT EXISTS migration_status (
    workspace_id TEXT PRIMARY KEY,
    migrated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    total_items INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'migrating', 'completed', 'failed'))
);

-- ============================================
-- Views Úteis
-- ============================================

-- View: Items com content summary (para listagens)
CREATE VIEW IF NOT EXISTS v_items_summary AS
SELECT 
    i.id,
    i.workspace_id,
    i.parent_id,
    i.type,
    i.title,
    i.status,
    i.priority,
    i.due_date,
    i.properties,
    i.created_at,
    i.updated_at,
    CASE 
        WHEN ic.item_id IS NOT NULL THEN 1 
        ELSE 0 
    END AS has_content
FROM items i
LEFT JOIN item_content ic ON i.id = ic.item_id;

-- View: Backlinks (quem menciona este item)
CREATE VIEW IF NOT EXISTS v_backlinks AS
SELECT 
    r.target_id AS item_id,
    r.source_id AS linked_by_id,
    i.title AS linked_by_title,
    r.relation_type,
    r.created_at
FROM relations r
JOIN items i ON r.source_id = i.id
WHERE r.relation_type = 'mention';

-- View: Tasks pendentes por workspace
CREATE VIEW IF NOT EXISTS v_pending_tasks AS
SELECT 
    i.*,
    w.name AS workspace_name
FROM items i
JOIN workspaces w ON i.workspace_id = w.id
WHERE i.type = 'task'
  AND i.status NOT IN ('done', 'canceled', 'archived')
ORDER BY i.priority DESC, i.due_date ASC;

-- ============================================
-- Dados Iniciais (Seed)
-- ============================================

-- Workspace default (será sobrescrito pela aplicação)
INSERT OR IGNORE INTO workspaces (id, name, path, order_index)
VALUES ('default', 'Default Workspace', './default', 0);

-- ============================================
-- Performance PRAGMAs (executar na conexão)
-- ============================================
-- PRAGMA journal_mode = WAL;
-- PRAGMA synchronous = NORMAL;
-- PRAGMA cache_size = -64000; -- 64MB
-- PRAGMA temp_store = MEMORY;
