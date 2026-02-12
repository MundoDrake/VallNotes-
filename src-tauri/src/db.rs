use rusqlite::{Connection, params, OptionalExtension, Row};
use crate::models::*;
use std::path::Path;

pub struct Database {
    conn: Option<Connection>,
}

impl Database {
    pub fn new() -> Self {
        Self { conn: None }
    }
    
    pub fn initialize(&mut self, db_path: &Path) -> Result<(), String> {
        let conn = Connection::open(db_path)
            .map_err(|e| format!("Failed to open database: {}", e))?;
        
        // Performance PRAGMAs
        conn.execute("PRAGMA foreign_keys = ON", [])
            .map_err(|e| e.to_string())?;
        let _ : String = conn.query_row("PRAGMA journal_mode = WAL", [], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        conn.execute("PRAGMA synchronous = NORMAL", [])
            .map_err(|e| e.to_string())?;
        conn.execute("PRAGMA cache_size = -64000", []) // 64MB cache
            .map_err(|e| e.to_string())?;
        conn.execute("PRAGMA temp_store = MEMORY", [])
            .map_err(|e| e.to_string())?;
        
        self.conn = Some(conn);
        self.create_tables()?;
        
        Ok(())
    }
    
    fn create_tables(&self) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        // Workspaces
        conn.execute(
            "CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                path TEXT NOT NULL UNIQUE,
                order_index INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Items (Single Source of Truth)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                parent_id TEXT,
                type TEXT NOT NULL CHECK(type IN ('folder', 'file', 'database', 'task')),
                title TEXT,
                status TEXT CHECK(status IN ('backlog', 'todo', 'in_progress', 'review', 'done', 'canceled', 'archived')),
                priority INTEGER CHECK(priority BETWEEN 1 AND 5),
                due_date INTEGER,
                properties JSON DEFAULT '{}',
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
                FOREIGN KEY (parent_id) REFERENCES items(id) ON DELETE CASCADE
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Item Content (separado para performance)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS item_content (
                item_id TEXT PRIMARY KEY,
                content JSON NOT NULL,
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Relations
        conn.execute(
            "CREATE TABLE IF NOT EXISTS relations (
                source_id TEXT NOT NULL,
                target_id TEXT NOT NULL,
                relation_type TEXT NOT NULL DEFAULT 'mention' 
                    CHECK(relation_type IN ('mention', 'blocks', 'blocked_by', 'relates_to', 'parent', 'child')),
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                PRIMARY KEY (source_id, target_id, relation_type),
                FOREIGN KEY (source_id) REFERENCES items(id) ON DELETE CASCADE,
                FOREIGN KEY (target_id) REFERENCES items(id) ON DELETE CASCADE
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // FTS5 Virtual Table
        conn.execute(
            "CREATE VIRTUAL TABLE IF NOT EXISTS items_fts USING fts5(
                item_id UNINDEXED,
                title,
                content_text,
                tokenize='porter unicode61 remove_diacritics 1'
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Índices otimizados
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_parent ON items(parent_id)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_workspace ON items(workspace_id)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_type ON items(type)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_status ON items(status)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_priority ON items(priority)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_due_date ON items(due_date)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_workspace_status ON items(workspace_id, status)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_workspace_priority ON items(workspace_id, priority)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_items_updated_desc ON items(updated_at DESC)", [])
            .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_relations_target ON relations(target_id)", [])
            .map_err(|e| e.to_string())?;
        
        // Triggers FTS5
        conn.execute(
            "CREATE TRIGGER IF NOT EXISTS items_fts_insert 
            AFTER INSERT ON items
            BEGIN
                INSERT INTO items_fts(item_id, title, content_text)
                VALUES (NEW.id, NEW.title, '');
            END",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE TRIGGER IF NOT EXISTS items_fts_update_title
            AFTER UPDATE OF title ON items
            BEGIN
                UPDATE items_fts 
                SET title = NEW.title 
                WHERE item_id = NEW.id;
            END",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE TRIGGER IF NOT EXISTS items_fts_delete
            AFTER DELETE ON items
            BEGIN
                DELETE FROM items_fts WHERE item_id = OLD.id;
            END",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE TRIGGER IF NOT EXISTS items_fts_content_update
            AFTER UPDATE OF content ON item_content
            BEGIN
                UPDATE items_fts 
                SET content_text = json_extract(NEW.content, '$.text')
                WHERE item_id = NEW.item_id;
            END",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE TRIGGER IF NOT EXISTS items_fts_content_insert
            AFTER INSERT ON item_content
            BEGIN
                UPDATE items_fts 
                SET content_text = json_extract(NEW.content, '$.text')
                WHERE item_id = NEW.item_id;
            END",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Migration status table
        conn.execute(
            "CREATE TABLE IF NOT EXISTS migration_status (
                workspace_id TEXT PRIMARY KEY,
                migrated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                total_items INTEGER DEFAULT 0,
                status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'migrating', 'completed', 'failed'))
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        Ok(())
    }
    
    // ============================================
    // Row Converters
    // ============================================
    
    fn row_to_item(row: &Row) -> Result<Item, rusqlite::Error> {
        Ok(Item {
            id: row.get(0)?,
            workspace_id: row.get(1)?,
            parent_id: row.get(2)?,
            item_type: match row.get::<_, String>(3)?.as_str() {
                "folder" => ItemType::Folder,
                "file" => ItemType::File,
                "database" => ItemType::Database,
                "task" => ItemType::Task,
                _ => ItemType::File,
            },
            title: row.get(4)?,
            status: row.get(5)?,
            priority: row.get(6)?,
            due_date: row.get(7)?,
            properties: serde_json::from_str(&row.get::<_, String>(8)?).unwrap_or_default(),
            created_at: row.get(9)?,
            updated_at: row.get(10)?,
        })
    }
    
    // ============================================
    // Item CRUD Operations
    // ============================================
    
    pub fn create_item(&self, item: &Item) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "INSERT INTO items (id, workspace_id, parent_id, type, title, status, priority, due_date, properties, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                &item.id,
                &item.workspace_id,
                &item.parent_id,
                item.item_type.as_str(),
                &item.title,
                &item.status,
                item.priority,
                item.due_date,
                &item.properties.to_string(),
                item.created_at,
                item.updated_at,
            ],
        ).map_err(|e| format!("Failed to create item: {}", e))?;
        
        Ok(())
    }
    
    pub fn get_item(&self, id: &str) -> Result<Option<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let item = conn.query_row(
            "SELECT id, workspace_id, parent_id, type, title, status, priority, due_date, properties, created_at, updated_at
             FROM items WHERE id = ?1",
            [id],
            Self::row_to_item,
        ).optional().map_err(|e| e.to_string())?;
        
        Ok(item)
    }
    
    pub fn get_items(&self, filters: &ItemFilters) -> Result<Vec<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut query = String::from(
            "SELECT id, workspace_id, parent_id, type, title, status, priority, due_date, properties, created_at, updated_at 
             FROM items WHERE 1=1"
        );
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();
        
        // Filtro por workspace
        if let Some(ref ws_id) = filters.workspace_id {
            query.push_str(" AND workspace_id = ?");
            params_vec.push(Box::new(ws_id.clone()));
        }
        
        // Filtro por parent
        if let Some(ref parent_id) = filters.parent_id {
            query.push_str(" AND parent_id = ?");
            params_vec.push(Box::new(parent_id.clone()));
        } else if filters.root_only {
            query.push_str(" AND parent_id IS NULL");
        }
        
        // Filtro por tipo
        if let Some(ref types) = filters.item_types {
            if !types.is_empty() {
                let placeholders: Vec<String> = types.iter().map(|_| "?".to_string()).collect();
                query.push_str(&format!(" AND type IN ({})", placeholders.join(",")));
                for t in types {
                    params_vec.push(Box::new(t.as_str().to_string()));
                }
            }
        }
        
        // Filtro por status
        if let Some(ref status) = filters.status {
            query.push_str(" AND status = ?");
            params_vec.push(Box::new(status.clone()));
        }
        
        // Filtro por prioridade
        if let Some(priority) = filters.priority {
            query.push_str(" AND priority = ?");
            params_vec.push(Box::new(priority));
        }
        
        // Filtro por due_date
        if let Some(ref due_before) = filters.due_before {
            query.push_str(" AND due_date <= ?");
            params_vec.push(Box::new(*due_before));
        }
        if let Some(ref due_after) = filters.due_after {
            query.push_str(" AND due_date >= ?");
            params_vec.push(Box::new(*due_after));
        }
        
        // Ordenação - Allow-list para prevenir SQL Injection
        let sort_column = match filters.sort_by.as_deref().unwrap_or("updated_at") {
            "title" => "title",
            "status" => "status",
            "priority" => "priority",
            "due_date" => "due_date",
            "created_at" => "created_at",
            "updated_at" => "updated_at",
            _ => "updated_at",
        };

        query.push_str(&format!(" ORDER BY {} {}", 
            sort_column,
            if filters.sort_desc { "DESC" } else { "ASC" }
        ));
        
        // Limit
        if let Some(limit) = filters.limit {
            query.push_str(&format!(" LIMIT {}", limit));
        }
        
        let param_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter()
            .map(|p| p.as_ref())
            .collect();
        
        let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;
        let items = stmt.query_map(&param_refs[..], Self::row_to_item)
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(items)
    }
    
    pub fn upsert_item(&self, item: &Item) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "INSERT INTO items (
                id, workspace_id, parent_id, type, title, status, priority, 
                due_date, properties, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                status = excluded.status,
                priority = excluded.priority,
                due_date = excluded.due_date,
                properties = excluded.properties,
                updated_at = excluded.updated_at,
                parent_id = excluded.parent_id",
            params![
                &item.id,
                &item.workspace_id,
                &item.parent_id,
                &item.item_type.as_str(),
                &item.title,
                &item.status,
                item.priority,
                item.due_date,
                &item.properties.to_string(),
                item.created_at,
                item.updated_at,
            ],
        ).map_err(|e| format!("Failed to upsert item: {}", e))?;
        
        Ok(())
    }

    pub fn update_item(&self, item: &Item) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "UPDATE items SET
                title = ?1,
                status = ?2,
                priority = ?3,
                due_date = ?4,
                properties = ?5,
                updated_at = ?6,
                parent_id = ?7
             WHERE id = ?8",
            params![
                &item.title,
                &item.status,
                item.priority,
                item.due_date,
                &item.properties.to_string(),
                item.updated_at,
                &item.parent_id,
                &item.id,
            ],
        ).map_err(|e| format!("Failed to update item: {}", e))?;
        
        Ok(())
    }
    
    pub fn update_item_properties(&self, id: &str, updates: &ItemPropertyUpdate) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();
        
        if let Some(ref title) = updates.title {
            fields.push("title = ?".to_string());
            params.push(Box::new(title.clone()));
        }
        if let Some(ref status) = updates.status {
            fields.push("status = ?".to_string());
            params.push(Box::new(status.clone()));
        }
        if let Some(priority) = updates.priority {
            fields.push("priority = ?".to_string());
            params.push(Box::new(priority));
        }
        if let Some(due_date) = updates.due_date {
            fields.push("due_date = ?".to_string());
            params.push(Box::new(due_date));
        }
        if let Some(ref props) = updates.properties {
            fields.push("properties = ?".to_string());
            params.push(Box::new(props.to_string()));
        }
        if let Some(ref parent_id) = updates.parent_id {
            fields.push("parent_id = ?".to_string());
            params.push(Box::new(parent_id.clone()));
        }
        
        if fields.is_empty() {
            return Ok(());
        }
        
        fields.push("updated_at = ?".to_string());
        params.push(Box::new(chrono::Utc::now().timestamp_millis()));
        params.push(Box::new(id.to_string()));
        
        let query = format!("UPDATE items SET {} WHERE id = ?", fields.join(", "));
        
        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter()
            .map(|p| p.as_ref())
            .collect();
        
        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update properties: {}", e))?;
        
        Ok(())
    }
    
    pub fn delete_item(&self, id: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute("DELETE FROM items WHERE id = ?1", [id])
            .map_err(|e| format!("Failed to delete item: {}", e))?;
        
        Ok(())
    }
    
    // ============================================
    // Content Operations
    // ============================================
    
    pub fn save_content(&self, item_id: &str, content: &serde_json::Value) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let now = chrono::Utc::now().timestamp_millis();
        
        conn.execute(
            "INSERT INTO item_content (item_id, content, updated_at)
             VALUES (?1, ?2, ?3)
             ON CONFLICT(item_id) DO UPDATE SET
                content = excluded.content,
                updated_at = excluded.updated_at",
            params![item_id, &content.to_string(), now],
        ).map_err(|e| format!("Failed to save content: {}", e))?;
        
        Ok(())
    }
    
    pub fn load_content(&self, item_id: &str) -> Result<Option<ItemContent>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let content = conn.query_row(
            "SELECT item_id, content, updated_at FROM item_content WHERE item_id = ?1",
            [item_id],
            |row| {
                Ok(ItemContent {
                    item_id: row.get(0)?,
                    content: serde_json::from_str(&row.get::<_, String>(1)?).unwrap_or_default(),
                    updated_at: row.get(2)?,
                })
            },
        ).optional().map_err(|e| e.to_string())?;
        
        Ok(content)
    }
    
    // ============================================
    // FTS5 Search
    // ============================================
    
    pub fn search_items(&self, workspace_id: &str, query: &str, limit: Option<i64>) -> Result<Vec<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let limit_clause = limit.map(|l| format!("LIMIT {}", l)).unwrap_or_default();
        
        let mut stmt = conn.prepare(&format!(
            "SELECT i.id, i.workspace_id, i.parent_id, i.type, i.title, i.status, i.priority, 
                    i.due_date, i.properties, i.created_at, i.updated_at
             FROM items_fts fts
             JOIN items i ON fts.item_id = i.id
             WHERE i.workspace_id = ?1
               AND items_fts MATCH ?2
             ORDER BY rank
             {}",
            limit_clause
        )).map_err(|e| e.to_string())?;
        
        let items = stmt.query_map(params![workspace_id, query], Self::row_to_item)
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(items)
    }
    
    // ============================================
    // Relations
    // ============================================
    
    pub fn create_relation(&self, source_id: &str, target_id: &str, relation_type: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "INSERT OR IGNORE INTO relations (source_id, target_id, relation_type)
             VALUES (?1, ?2, ?3)",
            params![source_id, target_id, relation_type],
        ).map_err(|e| format!("Failed to create relation: {}", e))?;
        
        Ok(())
    }
    
    pub fn delete_relation(&self, source_id: &str, target_id: &str, relation_type: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "DELETE FROM relations WHERE source_id = ?1 AND target_id = ?2 AND relation_type = ?3",
            params![source_id, target_id, relation_type],
        ).map_err(|e| format!("Failed to delete relation: {}", e))?;
        
        Ok(())
    }
    
    pub fn get_relations(&self, item_id: &str, relation_type: Option<&str>) -> Result<Vec<Relation>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let query_str = if relation_type.is_some() {
            "SELECT source_id, target_id, relation_type, created_at
             FROM relations 
             WHERE source_id = ?1 AND relation_type = ?2
             ORDER BY created_at DESC"
        } else {
            "SELECT source_id, target_id, relation_type, created_at
             FROM relations 
             WHERE source_id = ?1
             ORDER BY created_at DESC"
        };
        
        let mut stmt = conn.prepare(query_str).map_err(|e| e.to_string())?;
        
        let relations: Vec<Relation> = if let Some(rt) = relation_type {
            stmt.query_map(params![item_id, rt], |row| {
                Ok(Relation {
                    source_id: row.get(0)?,
                    target_id: row.get(1)?,
                    relation_type: row.get(2)?,
                    created_at: row.get(3)?,
                })
            }).map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?
        } else {
            stmt.query_map([item_id], |row| {
                Ok(Relation {
                    source_id: row.get(0)?,
                    target_id: row.get(1)?,
                    relation_type: row.get(2)?,
                    created_at: row.get(3)?,
                })
            }).map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?
        };
        
        Ok(relations)
    }
    
    pub fn get_backlinks(&self, item_id: &str) -> Result<Vec<Relation>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut stmt = conn.prepare(
            "SELECT source_id, target_id, relation_type, created_at
             FROM relations 
             WHERE target_id = ?1
             ORDER BY created_at DESC"
        ).map_err(|e| e.to_string())?;
        
        let relations = stmt.query_map([item_id], |row| {
            Ok(Relation {
                source_id: row.get(0)?,
                target_id: row.get(1)?,
                relation_type: row.get(2)?,
                created_at: row.get(3)?,
            })
        }).map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(relations)
    }
    
    // ============================================
    // Workspaces
    // ============================================
    
    pub fn create_workspace(&self, workspace: &Workspace) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let now = chrono::Utc::now().timestamp_millis();
        
        conn.execute(
            "INSERT INTO workspaces (id, name, path, order_index, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                &workspace.id,
                &workspace.name,
                &workspace.path,
                workspace.order_index,
                now,
                now,
            ],
        ).map_err(|e| format!("Failed to create workspace: {}", e))?;
        
        Ok(())
    }
    
    pub fn get_workspaces(&self) -> Result<Vec<Workspace>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut stmt = conn.prepare(
            "SELECT id, name, path, order_index, created_at, updated_at 
             FROM workspaces ORDER BY order_index ASC"
        ).map_err(|e| e.to_string())?;
        
        let workspaces = stmt.query_map([], |row| {
            let created_at_ms: i64 = row.get(4)?;
            let updated_at_ms: i64 = row.get(5)?;
            
            Ok(Workspace {
                id: row.get(0)?,
                name: row.get(1)?,
                path: row.get(2)?,
                order_index: row.get(3)?,
                created_at: chrono::DateTime::from_timestamp_millis(created_at_ms)
                    .map(|dt| dt.to_rfc3339())
                    .unwrap_or_default(),
                updated_at: chrono::DateTime::from_timestamp_millis(updated_at_ms)
                    .map(|dt| dt.to_rfc3339())
                    .unwrap_or_default(),
            })
        }).map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(workspaces)
    }

    pub fn rename_workspace(&self, id: &str, new_name: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let now = chrono::Utc::now().timestamp_millis();
        
        conn.execute(
            "UPDATE workspaces SET name = ?1, updated_at = ?2 WHERE id = ?3",
            params![new_name, now, id],
        ).map_err(|e| format!("Failed to rename workspace: {}", e))?;
        
        Ok(())
    }

    pub fn delete_workspace(&self, id: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute("DELETE FROM workspaces WHERE id = ?1", [id])
            .map_err(|e| format!("Failed to delete workspace: {}", e))?;
        
        Ok(())
    }

    pub fn update_workspace_order(&self, id: &str, order: i64) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let now = chrono::Utc::now().timestamp_millis();
        
        conn.execute(
            "UPDATE workspaces SET order_index = ?1, updated_at = ?2 WHERE id = ?3",
            params![order, now, id],
        ).map_err(|e| format!("Failed to update workspace order: {}", e))?;
        
        Ok(())
    }
    
    // ============================================
    // Migration Status
    // ============================================
    
    pub fn set_migration_status(&self, workspace_id: &str, status: &MigrationStatus) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "INSERT INTO migration_status (workspace_id, migrated_at, total_items, status)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(workspace_id) DO UPDATE SET
                migrated_at = excluded.migrated_at,
                total_items = excluded.total_items,
                status = excluded.status",
            params![
                workspace_id,
                status.migrated_at,
                status.total_items,
                &status.status,
            ],
        ).map_err(|e| format!("Failed to set migration status: {}", e))?;
        
        Ok(())
    }
    
    pub fn get_migration_status(&self, workspace_id: &str) -> Result<Option<MigrationStatus>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let status = conn.query_row(
            "SELECT workspace_id, migrated_at, total_items, status
             FROM migration_status WHERE workspace_id = ?1",
            [workspace_id],
            |row| {
                Ok(MigrationStatus {
                    workspace_id: row.get(0)?,
                    migrated_at: row.get(1)?,
                    total_items: row.get(2)?,
                    status: row.get(3)?,
                })
            },
        ).optional().map_err(|e| e.to_string())?;
        
        Ok(status)
    }
    
    // ============================================
    // Batch Operations (para performance)
    // ============================================
    
    pub fn batch_create_items(&mut self, items: &[Item]) -> Result<(), String> {
        let conn = self.conn.as_mut().ok_or("Database not initialized")?;
        
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        
        for item in items {
            tx.execute(
                "INSERT INTO items (id, workspace_id, parent_id, type, title, status, priority, due_date, properties, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
                params![
                    &item.id,
                    &item.workspace_id,
                    &item.parent_id,
                    item.item_type.as_str(),
                    &item.title,
                    &item.status,
                    item.priority,
                    item.due_date,
                    &item.properties.to_string(),
                    item.created_at,
                    item.updated_at,
                ],
            ).map_err(|e| format!("Failed to batch insert item: {}", e))?;
        }
        
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }
    
    pub fn batch_delete_items(&mut self, item_ids: &[String]) -> Result<(), String> {
        let conn = self.conn.as_mut().ok_or("Database not initialized")?;
        
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        
        for id in item_ids {
            tx.execute("DELETE FROM items WHERE id = ?1", [id])
                .map_err(|e| format!("Failed to batch delete item: {}", e))?;
        }
        
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }

}

