/// Sistema de Auditoria (Event Log)
///
/// Tabela events: append-only, imutável
/// Registra todas as mudanças de estado para auditoria, debugging e undo/redo futuro
///
/// Eventos devem ser registrados DENTRO da mesma transação da operação principal
/// para garantir atomicidade.
use rusqlite::{params, Connection, Transaction};
use serde_json::Value;

/// Logger de auditoria
pub struct AuditLogger;

impl AuditLogger {
    pub fn new() -> Self {
        Self
    }

    /// Registra um evento de auditoria dentro de uma transação ativa
    ///
    /// # Arguments
    /// * `tx` - Transação ativa do SQLite
    /// * `event_type` - Tipo do evento (ex: "state_changed", "created", "deleted")
    /// * `entity_type` - Tipo da entidade (ex: "work_item", "module", "project")
    /// * `entity_id` - ID da entidade (ex: "WI-42")
    /// * `from_state` - Estado anterior (opcional)
    /// * `to_state` - Novo estado (opcional)
    /// * `actor_id` - ID do usuário/sistema que realizou a ação (opcional)
    /// * `metadata` - Dados adicionais em JSON (opcional)
    ///
    /// # Example
    /// ```rust
    /// let mut tx = conn.transaction()?;
    ///
    /// // Operação principal
    /// tx.execute("INSERT INTO issues ...", params)?;
    ///
    /// // Log de auditoria na MESMA transação
    /// audit.log_event_in_tx(
    ///     &mut tx,
    ///     "created",
    ///     "work_item",
    ///     "WI-42",
    ///     None,
    ///     Some("backlog"),
    ///     Some("user-123"),
    ///     None,
    /// )?;
    ///
    /// tx.commit()?;
    /// ```
    pub fn log_event_in_tx(
        &self,
        tx: &Transaction,
        event_type: &str,
        entity_type: &str,
        entity_id: &str,
        from_state: Option<&str>,
        to_state: Option<&str>,
        actor_id: Option<&str>,
        metadata: Option<Value>,
    ) -> Result<(), rusqlite::Error> {
        let event_id = crate::uuid::generate_id();
        let now = chrono::Utc::now().timestamp_millis();
        let meta = metadata.map(|m| m.to_string()).unwrap_or_default();

        tx.execute(
            "INSERT INTO events (id, event_type, entity_type, entity_id, from_state, to_state, actor_id, metadata, occurred_at) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                event_id,
                event_type,
                entity_type,
                entity_id,
                from_state,
                to_state,
                actor_id,
                meta,
                now,
            ],
        )?;

        Ok(())
    }

    /// Registra um evento de auditoria em uma conexão (não-transacional)
    ///
    /// ⚠️ WARNING: Prefira usar `log_event_in_tx` para garantir atomicidade
    /// com a operação principal. Use este método apenas quando não houver
    /// transação ativa.
    pub fn log_event(
        &self,
        conn: &Connection,
        event_type: &str,
        entity_type: &str,
        entity_id: &str,
        from_state: Option<&str>,
        to_state: Option<&str>,
        actor_id: Option<&str>,
        metadata: Option<Value>,
    ) -> Result<(), rusqlite::Error> {
        let event_id = crate::uuid::generate_id();
        let now = chrono::Utc::now().timestamp_millis();
        let meta = metadata.map(|m| m.to_string()).unwrap_or_default();

        conn.execute(
            "INSERT INTO events (id, event_type, entity_type, entity_id, from_state, to_state, actor_id, metadata, occurred_at) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                event_id,
                event_type,
                entity_type,
                entity_id,
                from_state,
                to_state,
                actor_id,
                meta,
                now,
            ],
        )?;

        Ok(())
    }

    /// Busca eventos de auditoria para uma entidade específica
    pub fn get_events_for_entity(
        &self,
        conn: &Connection,
        entity_type: &str,
        entity_id: &str,
        limit: Option<i64>,
    ) -> Result<Vec<AuditEvent>, rusqlite::Error> {
        let limit = limit.unwrap_or(50);

        let mut stmt = conn.prepare(
            "SELECT id, event_type, entity_type, entity_id, from_state, to_state, actor_id, metadata, occurred_at 
             FROM events 
             WHERE entity_type = ?1 AND entity_id = ?2 
             ORDER BY occurred_at DESC 
             LIMIT ?3"
        )?;

        let events = stmt
            .query_map(params![entity_type, entity_id, limit], |row| {
                Ok(AuditEvent {
                    id: row.get(0)?,
                    event_type: row.get(1)?,
                    entity_type: row.get(2)?,
                    entity_id: row.get(3)?,
                    from_state: row.get(4)?,
                    to_state: row.get(5)?,
                    actor_id: row.get(6)?,
                    metadata: row.get(7)?,
                    occurred_at: row.get(8)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Ok(events)
    }

    /// Busca eventos recentes (para activity log na UI)
    pub fn get_recent_events(
        &self,
        conn: &Connection,
        project_id: &str,
        limit: Option<i64>,
    ) -> Result<Vec<AuditEventWithDetails>, rusqlite::Error> {
        let limit = limit.unwrap_or(20);

        let mut stmt = conn.prepare(
            "SELECT e.id, e.event_type, e.entity_type, e.entity_id, e.from_state, e.to_state, e.actor_id, e.metadata, e.occurred_at,
                    i.title as entity_title
             FROM events e
             LEFT JOIN issues i ON e.entity_id = i.display_name AND e.entity_type = 'work_item'
             WHERE i.project_id = ?1 OR e.entity_id LIKE ?2 || '-%'
             ORDER BY e.occurred_at DESC 
             LIMIT ?3"
        )?;

        let events = stmt
            .query_map(params![project_id, project_id, limit], |row| {
                Ok(AuditEventWithDetails {
                    id: row.get(0)?,
                    event_type: row.get(1)?,
                    entity_type: row.get(2)?,
                    entity_id: row.get(3)?,
                    from_state: row.get(4)?,
                    to_state: row.get(5)?,
                    actor_id: row.get(6)?,
                    metadata: row.get(7)?,
                    occurred_at: row.get(8)?,
                    entity_title: row.get(9)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Ok(events)
    }
}

impl Default for AuditLogger {
    fn default() -> Self {
        Self::new()
    }
}

/// Evento de auditoria (estrutura da tabela events)
#[derive(Debug, Clone)]
pub struct AuditEvent {
    pub id: String,
    pub event_type: String,
    pub entity_type: String,
    pub entity_id: String,
    pub from_state: Option<String>,
    pub to_state: Option<String>,
    pub actor_id: Option<String>,
    pub metadata: Option<String>, // JSON como string
    pub occurred_at: i64,
}

/// Evento de auditoria com detalhes adicionais para UI
#[derive(Debug, Clone)]
pub struct AuditEventWithDetails {
    pub id: String,
    pub event_type: String,
    pub entity_type: String,
    pub entity_id: String,
    pub from_state: Option<String>,
    pub to_state: Option<String>,
    pub actor_id: Option<String>,
    pub metadata: Option<String>,
    pub occurred_at: i64,
    pub entity_title: Option<String>,
}

/// Constantes para tipos de eventos comuns
pub mod event_types {
    pub const CREATED: &str = "created";
    pub const UPDATED: &str = "updated";
    pub const DELETED: &str = "deleted"; // Soft delete
    pub const STATE_CHANGED: &str = "state_changed";
    pub const ASSIGNED: &str = "assigned";
    pub const UNASSIGNED: &str = "unassigned";
    pub const MOVED_TO_CYCLE: &str = "moved_to_cycle";
    pub const MOVED_TO_MODULE: &str = "moved_to_module";
    pub const ARCHIVED: &str = "archived";
}

/// Constantes para tipos de entidades
pub mod entity_types {
    pub const WORK_ITEM: &str = "work_item";
    pub const MODULE: &str = "module";
    pub const CYCLE: &str = "cycle";
    pub const PROJECT: &str = "project";
    pub const VIEW: &str = "view";
    pub const PAGE: &str = "page";
    pub const EPIC: &str = "epic";
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;

    fn setup_test_db() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute(
            "CREATE TABLE events (
                id TEXT PRIMARY KEY,
                event_type TEXT NOT NULL,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                from_state TEXT,
                to_state TEXT,
                actor_id TEXT,
                metadata TEXT,
                occurred_at INTEGER NOT NULL
            )",
            [],
        )
        .unwrap();
        conn
    }

    #[test]
    fn test_log_event() {
        let conn = setup_test_db();
        let audit = AuditLogger::new();

        audit
            .log_event(
                &conn,
                "state_changed",
                "work_item",
                "WI-42",
                Some("backlog"),
                Some("in_progress"),
                Some("user-123"),
                None,
            )
            .unwrap();

        let events = audit
            .get_events_for_entity(&conn, "work_item", "WI-42", None)
            .unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].event_type, "state_changed");
        assert_eq!(events[0].from_state, Some("backlog".to_string()));
        assert_eq!(events[0].to_state, Some("in_progress".to_string()));
    }

    #[test]
    fn test_log_event_in_tx() {
        let mut conn = setup_test_db();
        let audit = AuditLogger::new();

        let tx = conn.transaction().unwrap();

        audit
            .log_event_in_tx(
                &tx,
                "created",
                "work_item",
                "WI-1",
                None,
                Some("backlog"),
                Some("system"),
                None,
            )
            .unwrap();

        tx.commit().unwrap();

        let events = audit
            .get_events_for_entity(&conn, "work_item", "WI-1", None)
            .unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].event_type, "created");
    }
}
