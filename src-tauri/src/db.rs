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
    
    pub async fn initialize(&mut self, db_path: &Path) -> Result<(), String> {
        let conn = Connection::open(db_path)
            .map_err(|e| format!("Failed to open database: {}", e))?;
        
        // Habilitar foreign keys
        conn.execute("PRAGMA foreign_keys = ON", [])
            .map_err(|e| e.to_string())?;
        
        // Configurar WAL mode para melhor performance
        conn.execute("PRAGMA journal_mode = WAL", [])
            .map_err(|e| e.to_string())?;
        
        self.conn = Some(conn);
        self.create_tables()?;
        
        Ok(())
    }
    
    fn create_tables(&self) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        // Tabela items
        conn.execute(
            "CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                path TEXT UNIQUE NOT NULL,
                type TEXT NOT NULL CHECK(type IN ('folder', 'file', 'database')),
                title TEXT,
                properties JSON DEFAULT '{}',
                content_hash TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                parent_id TEXT,
                FOREIGN KEY(parent_id) REFERENCES items(id) ON DELETE CASCADE
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Índices para items
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_items_workspace ON items(workspace_id)",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_items_parent ON items(parent_id)",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_items_type ON items(type)",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_items_updated ON items(updated_at DESC)",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Índices JSON para propriedades
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_items_props_status 
             ON items(CAST(json_extract(properties, '$.status') AS TEXT))",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_items_props_priority 
             ON items(CAST(json_extract(properties, '$.priority') AS TEXT))",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Tabela workspaces
        conn.execute(
            "CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                path TEXT NOT NULL UNIQUE,
                order_index INTEGER DEFAULT 0,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Tabela relations (backlinks)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS relations (
                source_id TEXT NOT NULL,
                target_id TEXT NOT NULL,
                relation_type TEXT NOT NULL DEFAULT 'mention',
                created_at INTEGER NOT NULL,
                PRIMARY KEY (source_id, target_id, relation_type),
                FOREIGN KEY(source_id) REFERENCES items(id) ON DELETE CASCADE,
                FOREIGN KEY(target_id) REFERENCES items(id) ON DELETE CASCADE
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_relations_target ON relations(target_id)",
            [],
        ).map_err(|e| e.to_string())?;
        
        // Tabela de controle de migração
        conn.execute(
            "CREATE TABLE IF NOT EXISTS migration_status (
                workspace_id TEXT PRIMARY KEY,
                migrated_at INTEGER NOT NULL,
                total_files INTEGER,
                status TEXT DEFAULT 'pending'
            )",
            [],
        ).map_err(|e| e.to_string())?;
        
        Ok(())
    }
    
    // Helper para converter row em Item
    fn row_to_item(row: &Row) -> Result<Item, rusqlite::Error> {
        Ok(Item {
            id: row.get(0)?,
            workspace_id: row.get(1)?,
            path: row.get(2)?,
            item_type: match row.get::<_, String>(3)?.as_str() {
                "folder" => ItemType::Folder,
                "file" => ItemType::File,
                "database" => ItemType::Database,
                _ => ItemType::File,
            },
            title: row.get(4)?,
            properties: serde_json::from_str(&row.get::<_, String>(5)?).unwrap_or_default(),
            content_hash: row.get(6)?,
            created_at: row.get(7)?,
            updated_at: row.get(8)?,
            parent_id: row.get(9)?,
        })
    }
    
    // CRUD Operations
    pub fn insert_item(&self, item: &Item) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "INSERT INTO items (id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
             ON CONFLICT(id) DO UPDATE SET
               path = excluded.path,
               title = excluded.title,
               properties = excluded.properties,
               content_hash = excluded.content_hash,
               updated_at = excluded.updated_at,
               parent_id = excluded.parent_id",
            params![
                &item.id,
                &item.workspace_id,
                &item.path,
                item.item_type.as_str(),
                &item.title,
                &item.properties.to_string(),
                &item.content_hash,
                item.created_at,
                item.updated_at,
                &item.parent_id,
            ],
        ).map_err(|e| format!("Failed to insert item: {}", e))?;
        
        Ok(())
    }
    
    pub fn get_item(&self, id: &str) -> Result<Option<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let item = conn.query_row(
            "SELECT id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id
             FROM items WHERE id = ?1",
            [id],
            Self::row_to_item,
        ).optional().map_err(|e| e.to_string())?;
        
        Ok(item)
    }
    
    pub fn get_item_by_path(&self, workspace_id: &str, path: &str) -> Result<Option<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let item = conn.query_row(
            "SELECT id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id
             FROM items WHERE workspace_id = ?1 AND path = ?2",
            params![workspace_id, path],
            Self::row_to_item,
        ).optional().map_err(|e| e.to_string())?;
        
        Ok(item)
    }
    
    pub fn get_items_by_parent(&self, parent_id: Option<&str>) -> Result<Vec<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut stmt = if parent_id.is_some() {
            conn.prepare(
                "SELECT id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id
                 FROM items WHERE parent_id = ?1 ORDER BY type DESC, title ASC"
            ).map_err(|e| e.to_string())?
        } else {
            conn.prepare(
                "SELECT id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id
                 FROM items WHERE parent_id IS NULL ORDER BY type DESC, title ASC"
            ).map_err(|e| e.to_string())?
        };
        
        let items = if let Some(pid) = parent_id {
            stmt.query_map([pid], Self::row_to_item)
                .map_err(|e| e.to_string())?
                .collect::<Result<Vec<_>, _>>()
                .map_err(|e| e.to_string())?
        } else {
            stmt.query_map([], Self::row_to_item)
                .map_err(|e| e.to_string())?
                .collect::<Result<Vec<_>, _>>()
                .map_err(|e| e.to_string())?
        };
        
        Ok(items)
    }
    
    pub fn get_workspace_items(&self, workspace_id: &str) -> Result<Vec<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut stmt = conn.prepare(
            "SELECT id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id
             FROM items WHERE workspace_id = ?1 ORDER BY type DESC, title ASC"
        ).map_err(|e| e.to_string())?;
        
        let items = stmt.query_map([workspace_id], Self::row_to_item)
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(items)
    }
    
    pub fn update_item(&self, item: &Item) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "UPDATE items SET
                path = ?1,
                title = ?2,
                properties = ?3,
                content_hash = ?4,
                updated_at = ?5,
                parent_id = ?6
             WHERE id = ?7",
            params![
                &item.path,
                &item.title,
                &item.properties.to_string(),
                &item.content_hash,
                item.updated_at,
                &item.parent_id,
                &item.id,
            ],
        ).map_err(|e| format!("Failed to update item: {}", e))?;
        
        Ok(())
    }
    
    pub fn update_item_path(&self, id: &str, new_path: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "UPDATE items SET path = ?1 WHERE id = ?2",
            [new_path, id],
        ).map_err(|e| e.to_string())?;
        
        Ok(())
    }
    
    pub fn delete_item(&self, id: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "DELETE FROM items WHERE id = ?1",
            [id],
        ).map_err(|e| e.to_string())?;
        
        Ok(())
    }
    
    // Query dinâmica
    pub fn query_items(&self, sql: &str) -> Result<Vec<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
        
        let items = stmt.query_map([], Self::row_to_item)
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(items)
    }
    
    // Search
    pub fn search_items(&self, workspace_id: &str, query: &str) -> Result<Vec<Item>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let search_pattern = format!("%{}%", query);
        
        let mut stmt = conn.prepare(
            "SELECT id, workspace_id, path, type, title, properties, content_hash, created_at, updated_at, parent_id
             FROM items 
             WHERE workspace_id = ?1 
             AND (title LIKE ?2 OR path LIKE ?3)
             ORDER BY type DESC, title ASC"
        ).map_err(|e| e.to_string())?;
        
        let items = stmt.query_map(
            params![workspace_id, &search_pattern, &search_pattern],
            Self::row_to_item
        ).map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        
        Ok(items)
    }
    
    // Relations (Backlinks)
    pub fn create_relation(&self, source_id: &str, target_id: &str, relation_type: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let created_at = chrono::Utc::now().timestamp_millis();
        
        conn.execute(
            "INSERT OR IGNORE INTO relations (source_id, target_id, relation_type, created_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![source_id, target_id, relation_type, created_at],
        ).map_err(|e| format!("Failed to create relation: {}", e))?;
        
        Ok(())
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
    
    // Migration status
    pub fn set_migration_status(&self, workspace_id: &str, status: &MigrationStatus) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        conn.execute(
            "INSERT INTO migration_status (workspace_id, migrated_at, total_files, status)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(workspace_id) DO UPDATE SET
               migrated_at = excluded.migrated_at,
               total_files = excluded.total_files,
               status = excluded.status",
            params![
                workspace_id,
                status.migrated_at,
                status.total_files,
                &status.status,
            ],
        ).map_err(|e| format!("Failed to set migration status: {}", e))?;
        
        Ok(())
    }
    
    pub fn get_migration_status(&self, workspace_id: &str) -> Result<Option<MigrationStatus>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        
        let status = conn.query_row(
            "SELECT workspace_id, migrated_at, total_files, status
             FROM migration_status WHERE workspace_id = ?1",
            [workspace_id],
            |row| {
                Ok(MigrationStatus {
                    workspace_id: row.get(0)?,
                    migrated_at: row.get(1)?,
                    total_files: row.get(2)?,
                    status: row.get(3)?,
                })
            },
        ).optional().map_err(|e| e.to_string())?;
        
        Ok(status)
    }
}
