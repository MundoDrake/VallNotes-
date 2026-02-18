use crate::models::*;
use rusqlite::{params, Connection, OptionalExtension};
use std::path::Path;

pub struct Database {
    conn: Option<Connection>,
}

impl Database {
    pub fn new() -> Self {
        Self { conn: None }
    }

    pub fn initialize(&mut self, db_path: &Path) -> Result<(), String> {
        let conn =
            Connection::open(db_path).map_err(|e| format!("Failed to open database: {}", e))?;

        // Performance PRAGMAs
        conn.execute("PRAGMA foreign_keys = ON", [])
            .map_err(|e| e.to_string())?;
        let _: String = conn
            .query_row("PRAGMA journal_mode = WAL", [], |row| row.get(0))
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

    /// Retorna uma referência à conexão ativa
    pub fn conn(&self) -> Result<&Connection, String> {
        self.conn
            .as_ref()
            .ok_or_else(|| "Database not initialized".to_string())
    }

    fn create_tables(&self) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        // Workspaces (Plane.so model)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Projects
        conn.execute(
            "CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                slug TEXT NOT NULL,
                description TEXT,
                identifier TEXT NOT NULL,
                icon TEXT,
                color TEXT,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                UNIQUE(workspace_id, slug)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // States (workflow states per project)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS states (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                color TEXT NOT NULL,
                order_index INTEGER NOT NULL DEFAULT 0,
                state_group TEXT NOT NULL CHECK(state_group IN ('backlog', 'unstarted', 'started', 'completed', 'canceled')),
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Modules (structural grouping)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS modules (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                description TEXT,
                order_index INTEGER NOT NULL DEFAULT 0,
                color TEXT,
                status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned', 'in_progress', 'completed')),
                start_date INTEGER,
                end_date INTEGER,
                lead TEXT,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Cycles (sprints)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS cycles (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                description TEXT,
                start_date INTEGER,
                end_date INTEGER,
                status TEXT NOT NULL DEFAULT 'upcoming' CHECK(status IN ('upcoming', 'active', 'completed')),
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Issues (central entity)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS issues (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                state_id TEXT NOT NULL REFERENCES states(id),
                module_id TEXT REFERENCES modules(id) ON DELETE SET NULL,
                cycle_id TEXT REFERENCES cycles(id) ON DELETE SET NULL,
                sequence_number INTEGER NOT NULL,
                display_name TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                priority TEXT NOT NULL DEFAULT 'none' CHECK(priority IN ('none', 'low', 'medium', 'high', 'urgent')),
                assignee_id TEXT,
                reporter_id TEXT NOT NULL,
                start_date INTEGER,
                due_date INTEGER,
                completed_at INTEGER,
                estimate INTEGER,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                UNIQUE(project_id, sequence_number)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Labels
        conn.execute(
            "CREATE TABLE IF NOT EXISTS labels (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                color TEXT NOT NULL,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Issue Labels (many-to-many)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS issue_labels (
                issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                label_id TEXT NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
                PRIMARY KEY (issue_id, label_id)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Activity Log (immutable)
        conn.execute(
            "CREATE TABLE IF NOT EXISTS activities (
                id TEXT PRIMARY KEY,
                issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                actor_id TEXT NOT NULL,
                field TEXT NOT NULL,
                old_value TEXT,
                new_value TEXT,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Comments
        conn.execute(
            "CREATE TABLE IF NOT EXISTS comments (
                id TEXT PRIMARY KEY,
                issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                author_id TEXT NOT NULL,
                content TEXT NOT NULL,
                parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Indexes
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_projects_workspace ON projects(workspace_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_states_project ON states(project_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_modules_project ON modules(project_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_cycles_project ON cycles(project_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_project ON issues(project_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_state ON issues(state_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_module ON issues(module_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_cycle ON issues(cycle_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_priority ON issues(priority)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_assignee ON issues(assignee_id)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_created ON issues(created_at DESC)",
            [],
        )
        .map_err(|e| e.to_string())?;
        conn.execute("CREATE INDEX IF NOT EXISTS idx_activities_issue ON activities(issue_id, created_at DESC)", [])
            .map_err(|e| e.to_string())?;
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_comments_issue ON comments(issue_id, created_at DESC)",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Quick Links table
        conn.execute(
            "CREATE TABLE IF NOT EXISTS quick_links (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                icon TEXT,
                color TEXT,
                order_index INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .map_err(|e| e.to_string())?;

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_quick_links_order ON quick_links(order_index)",
            [],
        )
        .map_err(|e| e.to_string())?;

        // Run migrations for new columns (safe to run multiple times)
        self.run_migrations()?;

        Ok(())
    }

    fn run_migrations(&self) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        // Migration 1: Add new columns to modules table
        let migrations = vec![
            "ALTER TABLE modules ADD COLUMN color TEXT",
            "ALTER TABLE modules ADD COLUMN status TEXT NOT NULL DEFAULT 'planned'",
            "ALTER TABLE modules ADD COLUMN start_date INTEGER",
            "ALTER TABLE modules ADD COLUMN end_date INTEGER",
            "ALTER TABLE modules ADD COLUMN lead TEXT",
        ];

        for migration in migrations {
            conn.execute(migration, []).ok();
        }

        // ============================================
        // MIGRATION 2: Soft Delete Support
        // ============================================
        let soft_delete_migrations = vec![
            "ALTER TABLE projects ADD COLUMN deleted_at INTEGER",
            "ALTER TABLE modules ADD COLUMN deleted_at INTEGER",
            "ALTER TABLE cycles ADD COLUMN deleted_at INTEGER",
            "ALTER TABLE issues ADD COLUMN deleted_at INTEGER",
            "ALTER TABLE labels ADD COLUMN deleted_at INTEGER",
            "ALTER TABLE comments ADD COLUMN deleted_at INTEGER",
        ];

        for migration in soft_delete_migrations {
            conn.execute(migration, []).ok();
        }

        // ============================================
        // MIGRATION 3: Sequence counters for ID generation
        // ============================================
        let sequence_migrations = vec![
            "ALTER TABLE projects ADD COLUMN wi_sequence INTEGER NOT NULL DEFAULT 0",
            "ALTER TABLE projects ADD COLUMN mod_sequence INTEGER NOT NULL DEFAULT 0",
            "ALTER TABLE projects ADD COLUMN cyc_sequence INTEGER NOT NULL DEFAULT 0",
        ];

        for migration in sequence_migrations {
            conn.execute(migration, []).ok();
        }

        // ============================================
        // MIGRATION 4: Events table (Audit Log)
        // ============================================
        conn.execute(
            "CREATE TABLE IF NOT EXISTS events (
                id TEXT PRIMARY KEY,
                event_type TEXT NOT NULL,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                from_state TEXT,
                to_state TEXT,
                actor_id TEXT,
                metadata TEXT,
                occurred_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
            )",
            [],
        )
        .ok();

        // ============================================
        // MIGRATION 5: Indexes for Soft Delete queries
        // ============================================
        let index_migrations = vec![
            "CREATE INDEX IF NOT EXISTS idx_projects_active ON projects(workspace_id, deleted_at)",
            "CREATE INDEX IF NOT EXISTS idx_modules_active ON modules(project_id, deleted_at)",
            "CREATE INDEX IF NOT EXISTS idx_cycles_active ON cycles(project_id, deleted_at)",
            "CREATE INDEX IF NOT EXISTS idx_issues_active ON issues(project_id, deleted_at)",
            "CREATE INDEX IF NOT EXISTS idx_events_entity ON events(entity_type, entity_id, occurred_at DESC)",
        ];

        for migration in index_migrations {
            conn.execute(migration, []).ok();
        }

        // ============================================
        // MIGRATION 6: Hierarchy Support (Epics & Sub-items)
        // ============================================

        // Adicionar epic_sequence nos projetos
        conn.execute(
            "ALTER TABLE projects ADD COLUMN epic_sequence INTEGER NOT NULL DEFAULT 0",
            [],
        )
        .ok();

        // Adicionar parent_id na tabela issues (para hierarquia WI -> Sub-WI)
        conn.execute(
            "ALTER TABLE issues ADD COLUMN parent_id TEXT REFERENCES issues(id) ON DELETE CASCADE",
            [],
        )
        .ok();

        // Adicionar epic_id na tabela issues (para vincular a um Epic)
        conn.execute("ALTER TABLE issues ADD COLUMN epic_id TEXT", [])
            .ok();

        // Criar tabela epics
        conn.execute(
            "CREATE TABLE IF NOT EXISTS epics (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                description TEXT,
                state TEXT NOT NULL DEFAULT 'backlog' CHECK(state IN ('backlog', 'in_progress', 'completed')),
                start_date INTEGER,
                end_date INTEGER,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                deleted_at INTEGER
            )",
            [],
        ).ok();

        // Criar tabela de relacionamentos entre issues
        conn.execute(
            "CREATE TABLE IF NOT EXISTS issue_relations (
                id TEXT PRIMARY KEY,
                source_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                target_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                relation_type TEXT NOT NULL CHECK(relation_type IN ('blocks', 'blocked_by', 'relates_to', 'duplicate_of', 'parent', 'child')),
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                UNIQUE(source_id, target_id, relation_type)
            )",
            [],
        ).ok();

        // Índices para hierarquia
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_parent ON issues(parent_id, deleted_at)",
            [],
        )
        .ok();

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issues_epic ON issues(epic_id, deleted_at)",
            [],
        )
        .ok();

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_epics_project ON epics(project_id, deleted_at)",
            [],
        )
        .ok();

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issue_relations_source ON issue_relations(source_id)",
            [],
        )
        .ok();

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_issue_relations_target ON issue_relations(target_id)",
            [],
        )
        .ok();

        // ============================================
        // MIGRATION 7: Views & Pages
        // ============================================

        // Adicionar view_sequence nos projetos
        conn.execute(
            "ALTER TABLE projects ADD COLUMN view_sequence INTEGER NOT NULL DEFAULT 0",
            [],
        )
        .ok();

        // Adicionar page_sequence nos projetos
        conn.execute(
            "ALTER TABLE projects ADD COLUMN page_sequence INTEGER NOT NULL DEFAULT 0",
            [],
        )
        .ok();

        // Criar tabela views
        conn.execute(
            "CREATE TABLE IF NOT EXISTS views (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                description TEXT,
                view_type TEXT NOT NULL CHECK(view_type IN ('project', 'personal')),
                layout TEXT NOT NULL DEFAULT 'list' CHECK(layout IN ('list', 'kanban', 'calendar', 'gantt', 'spreadsheet')),
                filters TEXT DEFAULT '{}',
                group_by TEXT,
                sub_group_by TEXT,
                sort_by TEXT,
                sort_direction TEXT DEFAULT 'asc' CHECK(sort_direction IN ('asc', 'desc')),
                is_favorite INTEGER DEFAULT 0,
                created_by TEXT NOT NULL,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                deleted_at INTEGER
            )",
            [],
        )
        .ok();

        // Criar tabela pages
        conn.execute(
            "CREATE TABLE IF NOT EXISTS pages (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                parent_id TEXT REFERENCES pages(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                content TEXT DEFAULT '{}',
                page_type TEXT NOT NULL CHECK(page_type IN ('meeting', 'spec', 'wiki', 'brainstorm')),
                visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public', 'private')),
                mentions TEXT DEFAULT '[]',
                created_by TEXT NOT NULL,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
                deleted_at INTEGER
            )",
            [],
        )
        .ok();

        // Índices para views
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_views_project ON views(project_id, deleted_at)",
            [],
        )
        .ok();

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_views_favorite ON views(created_by, is_favorite)",
            [],
        )
        .ok();

        // Índices para pages
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_pages_project ON pages(project_id, deleted_at)",
            [],
        )
        .ok();

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_pages_parent ON pages(parent_id, deleted_at)",
            [],
        )
        .ok();

        // ============================================
        // MIGRATION 8: Fix Missing Columns and Backfill
        // ============================================
        conn.execute(
            "ALTER TABLE issues ADD COLUMN display_name TEXT NOT NULL DEFAULT ''",
            [],
        )
        .ok();

        conn.execute(
            "ALTER TABLE issues ADD COLUMN sequence_number INTEGER NOT NULL DEFAULT 0",
            [],
        )
        .ok();

        // Backfill sequence_number for existing items (where 0)
        // Uses correlation to assign sequential numbers based on creation time per project
        conn.execute(
            "UPDATE issues 
             SET sequence_number = (
                 SELECT COUNT(*) 
                 FROM issues AS i2 
                 WHERE i2.project_id = issues.project_id 
                 AND (i2.created_at < issues.created_at OR (i2.created_at = issues.created_at AND i2.id <= issues.id))
             )
             WHERE sequence_number = 0",
            [],
        )
        .ok();

        // Backfill display_name for items that are empty (or were just defaults)
        // Set to WI-{sequence_number}
        conn.execute(
            "UPDATE issues 
             SET display_name = 'WI-' || sequence_number 
             WHERE display_name = '' OR display_name IS NULL",
            [],
        )
        .ok();

        Ok(())
    }

    // ============================================
    // WORKSPACE OPERATIONS
    // ============================================

    pub fn create_workspace(&self, workspace: &Workspace) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        conn.execute(
            "INSERT INTO workspaces (id, name, slug, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![&workspace.id, &workspace.name, &workspace.slug, now, now],
        )
        .map_err(|e| format!("Failed to create workspace: {}", e))?;

        Ok(())
    }

    pub fn get_workspaces(&self) -> Result<Vec<Workspace>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn.prepare(
            "SELECT id, name, slug, created_at, updated_at FROM workspaces ORDER BY created_at DESC"
        )
        .map_err(|e| e.to_string())?;

        let workspaces = stmt
            .query_map([], |row| {
                Ok(Workspace {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    slug: row.get(2)?,
                    created_at: row.get(3)?,
                    updated_at: row.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(workspaces)
    }

    // ============================================
    // PROJECT OPERATIONS
    // ============================================

    pub fn create_project(&self, project: &Project) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        conn.execute(
            "INSERT INTO projects (id, workspace_id, name, slug, description, identifier, icon, color, created_at, updated_at) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                &project.id,
                &project.workspace_id,
                &project.name,
                &project.slug,
                &project.description,
                &project.identifier,
                &project.icon,
                &project.color,
                now,
                now,
            ],
        )
        .map_err(|e| format!("Failed to create project: {}", e))?;

        // Create default states for the project
        self.create_default_states(&project.id)?;

        Ok(())
    }

    fn create_default_states(&self, project_id: &str) -> Result<(), String> {
        let default_states = vec![
            ("Backlog", "#6b7280", 0, "backlog"),
            ("Todo", "#3b82f6", 1, "unstarted"),
            ("In Progress", "#f59e0b", 2, "started"),
            ("Done", "#10b981", 3, "completed"),
        ];

        for (name, color, order, group) in default_states {
            let state_id = crate::uuid::generate_id();
            let conn = self.conn.as_ref().ok_or("Database not initialized")?;

            conn.execute(
                "INSERT INTO states (id, project_id, name, color, order_index, state_group, created_at) 
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![state_id, project_id, name, color, order, group, chrono::Utc::now().timestamp_millis()],
            )
            .map_err(|e| format!("Failed to create state: {}", e))?;
        }

        Ok(())
    }

    pub fn get_projects(&self, workspace_id: &str) -> Result<Vec<Project>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn.prepare(
            "SELECT id, workspace_id, name, slug, description, identifier, icon, color, created_at, updated_at 
             FROM projects WHERE workspace_id = ?1 AND deleted_at IS NULL ORDER BY created_at DESC"
        )
        .map_err(|e| e.to_string())?;

        let projects = stmt
            .query_map([workspace_id], |row| {
                Ok(Project {
                    id: row.get(0)?,
                    workspace_id: row.get(1)?,
                    name: row.get(2)?,
                    slug: row.get(3)?,
                    description: row.get(4)?,
                    identifier: row.get(5)?,
                    icon: row.get(6)?,
                    color: row.get(7)?,
                    created_at: row.get(8)?,
                    updated_at: row.get(9)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(projects)
    }

    // ============================================
    // STATE OPERATIONS
    // ============================================

    pub fn get_states(&self, project_id: &str) -> Result<Vec<State>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, name, color, order_index, state_group, created_at 
             FROM states WHERE project_id = ?1 ORDER BY order_index ASC",
            )
            .map_err(|e| e.to_string())?;

        let states = stmt
            .query_map([project_id], |row| {
                Ok(State {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    name: row.get(2)?,
                    color: row.get(3)?,
                    order_index: row.get(4)?,
                    state_group: row.get(5)?,
                    created_at: row.get(6)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(states)
    }

    // ============================================
    // ISSUE OPERATIONS
    // ============================================

    pub fn create_issue(&self, issue: &Issue) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO issues (id, project_id, state_id, module_id, cycle_id, sequence_number, 
             display_name, title, description, priority, assignee_id, reporter_id, 
             start_date, due_date, completed_at, estimate, created_at, updated_at) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)",
            params![
                &issue.id,
                &issue.project_id,
                &issue.state_id,
                &issue.module_id,
                &issue.cycle_id,
                issue.sequence_number,
                &issue.display_name,
                &issue.title,
                &issue.description,
                &issue.priority,
                &issue.assignee_id,
                &issue.reporter_id,
                issue.start_date,
                issue.due_date,
                issue.completed_at,
                issue.estimate,
                issue.created_at,
                issue.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create issue: {}", e))?;

        // Log activity
        self.create_activity(
            &issue.id,
            &issue.reporter_id,
            "created",
            None,
            Some(&issue.title),
        )?;

        Ok(())
    }

    pub fn get_issues(&self, project_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, state_id, module_id, cycle_id, epic_id, parent_id, sequence_number, 
             display_name, title, description, priority, assignee_id, reporter_id, 
             start_date, due_date, completed_at, estimate, created_at, updated_at 
             FROM issues WHERE project_id = ?1 AND deleted_at IS NULL ORDER BY sequence_number DESC",
            )
            .map_err(|e| e.to_string())?;

        let issues = stmt
            .query_map([project_id], |row| {
                Ok(Issue {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    state_id: row.get(2)?,
                    module_id: row.get(3)?,
                    cycle_id: row.get(4)?,
                    epic_id: row.get(5)?,
                    parent_id: row.get(6)?,
                    sequence_number: row.get(7)?,
                    display_name: row.get(8)?,
                    title: row.get(9)?,
                    description: row.get(10)?,
                    priority: row.get(11)?,
                    assignee_id: row.get(12)?,
                    reporter_id: row.get(13)?,
                    start_date: row.get(14)?,
                    due_date: row.get(15)?,
                    completed_at: row.get(16)?,
                    estimate: row.get(17)?,
                    created_at: row.get(18)?,
                    updated_at: row.get(19)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(issues)
    }

    pub fn get_issues_by_state(&self, state_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, state_id, module_id, cycle_id, epic_id, parent_id, sequence_number, 
             display_name, title, description, priority, assignee_id, reporter_id, 
             start_date, due_date, completed_at, estimate, created_at, updated_at 
             FROM issues WHERE state_id = ?1 AND deleted_at IS NULL ORDER BY sequence_number DESC",
            )
            .map_err(|e| e.to_string())?;

        let issues = stmt
            .query_map([state_id], |row| {
                Ok(Issue {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    state_id: row.get(2)?,
                    module_id: row.get(3)?,
                    cycle_id: row.get(4)?,
                    epic_id: row.get(5)?,
                    parent_id: row.get(6)?,
                    sequence_number: row.get(7)?,
                    display_name: row.get(8)?,
                    title: row.get(9)?,
                    description: row.get(10)?,
                    priority: row.get(11)?,
                    assignee_id: row.get(12)?,
                    reporter_id: row.get(13)?,
                    start_date: row.get(14)?,
                    due_date: row.get(15)?,
                    completed_at: row.get(16)?,
                    estimate: row.get(17)?,
                    created_at: row.get(18)?,
                    updated_at: row.get(19)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(issues)
    }

    pub fn update_issue(&self, issue: &Issue) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        conn.execute(
            "UPDATE issues SET 
             state_id = ?1, module_id = ?2, cycle_id = ?3, title = ?4, description = ?5,
             priority = ?6, assignee_id = ?7, start_date = ?8, due_date = ?9, 
             completed_at = ?10, estimate = ?11, updated_at = ?12
             WHERE id = ?13",
            params![
                &issue.state_id,
                &issue.module_id,
                &issue.cycle_id,
                &issue.title,
                &issue.description,
                &issue.priority,
                &issue.assignee_id,
                issue.start_date,
                issue.due_date,
                issue.completed_at,
                issue.estimate,
                now,
                &issue.id,
            ],
        )
        .map_err(|e| format!("Failed to update issue: {}", e))?;

        Ok(())
    }

    pub fn update_issue_state(
        &self,
        issue_id: &str,
        new_state_id: &str,
        actor_id: &str,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Get old state
        let old_state_id: String = conn
            .query_row(
                "SELECT state_id FROM issues WHERE id = ?1",
                [issue_id],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?;

        // Update issue
        conn.execute(
            "UPDATE issues SET state_id = ?1, updated_at = ?2 WHERE id = ?3",
            params![new_state_id, now, issue_id],
        )
        .map_err(|e| format!("Failed to update issue state: {}", e))?;

        // Log activity
        self.create_activity(
            issue_id,
            actor_id,
            "state",
            Some(&old_state_id),
            Some(new_state_id),
        )?;

        Ok(())
    }

    pub fn delete_issue(&self, issue_id: &str, actor_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Soft delete: marca com deleted_at em vez de remover
        conn.execute(
            "UPDATE issues SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now, issue_id],
        )
        .map_err(|e| format!("Failed to soft delete issue: {}", e))?;

        // Log audit event
        let audit = crate::audit::AuditLogger::new();
        audit
            .log_event(
                conn,
                crate::audit::event_types::DELETED,
                crate::audit::entity_types::WORK_ITEM,
                issue_id,
                None,
                Some("deleted"),
                actor_id,
                None,
            )
            .map_err(|e| format!("Failed to log delete event: {}", e))?;

        Ok(())
    }

    pub fn get_next_sequence_number(&self, project_id: &str) -> Result<i64, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let result: Option<i64> = conn
            .query_row(
                "SELECT COALESCE(MAX(sequence_number), 0) + 1 FROM issues WHERE project_id = ?1",
                [project_id],
                |row| row.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;

        Ok(result.unwrap_or(1))
    }

    // ============================================
    // ACTIVITY OPERATIONS
    // ============================================

    pub fn create_activity(
        &self,
        issue_id: &str,
        actor_id: &str,
        field: &str,
        old_value: Option<&str>,
        new_value: Option<&str>,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let activity_id = crate::uuid::generate_id();

        conn.execute(
            "INSERT INTO activities (id, issue_id, actor_id, field, old_value, new_value, created_at) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                activity_id,
                issue_id,
                actor_id,
                field,
                old_value,
                new_value,
                chrono::Utc::now().timestamp_millis(),
            ],
        )
        .map_err(|e| format!("Failed to create activity: {}", e))?;

        Ok(())
    }

    pub fn get_activities(&self, issue_id: &str) -> Result<Vec<Activity>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, issue_id, actor_id, field, old_value, new_value, created_at 
             FROM activities WHERE issue_id = ?1 ORDER BY created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let activities = stmt
            .query_map([issue_id], |row| {
                Ok(Activity {
                    id: row.get(0)?,
                    issue_id: row.get(1)?,
                    actor_id: row.get(2)?,
                    field: row.get(3)?,
                    old_value: row.get(4)?,
                    new_value: row.get(5)?,
                    created_at: row.get(6)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(activities)
    }

    // ============================================
    // MODULE OPERATIONS
    // ============================================

    pub fn create_module(&self, module: &crate::models::Module) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO modules (id, project_id, name, description, order_index, color, status, start_date, end_date, lead, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
            params![
                &module.id,
                &module.project_id,
                &module.name,
                &module.description,
                module.order_index,
                &module.color,
                &module.status,
                module.start_date,
                module.end_date,
                &module.lead,
                module.created_at,
                module.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create module: {}", e))?;

        Ok(())
    }

    pub fn get_modules(&self, project_id: &str) -> Result<Vec<crate::models::Module>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, name, description, order_index, color, status, start_date, end_date, lead, created_at, updated_at 
             FROM modules WHERE project_id = ?1 AND deleted_at IS NULL ORDER BY order_index ASC, created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let modules = stmt
            .query_map([project_id], |row| {
                Ok(crate::models::Module {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    name: row.get(2)?,
                    description: row.get(3)?,
                    order_index: row.get(4)?,
                    color: row.get(5)?,
                    status: row.get(6)?,
                    start_date: row.get(7)?,
                    end_date: row.get(8)?,
                    lead: row.get(9)?,
                    created_at: row.get(10)?,
                    updated_at: row.get(11)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(modules)
    }

    pub fn update_module(
        &self,
        id: &str,
        updates: &crate::models::UpdateModuleDto,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(ref name) = updates.name {
            fields.push("name = ?".to_string());
            params.push(Box::new(name.clone()));
        }
        if let Some(ref description) = updates.description {
            fields.push("description = ?".to_string());
            params.push(Box::new(description.clone()));
        }
        if let Some(order_index) = updates.order_index {
            fields.push("order_index = ?".to_string());
            params.push(Box::new(order_index));
        }
        if let Some(ref color) = updates.color {
            fields.push("color = ?".to_string());
            params.push(Box::new(color.clone()));
        }
        if let Some(start_date) = updates.start_date {
            fields.push("start_date = ?".to_string());
            params.push(Box::new(start_date));
        }
        if let Some(end_date) = updates.end_date {
            fields.push("end_date = ?".to_string());
            params.push(Box::new(end_date));
        }
        if let Some(ref lead) = updates.lead {
            fields.push("lead = ?".to_string());
            params.push(Box::new(lead.clone()));
        }

        if fields.is_empty() {
            return Ok(());
        }

        fields.push("updated_at = ?".to_string());
        params.push(Box::new(chrono::Utc::now().timestamp_millis()));
        params.push(Box::new(id.to_string()));

        let query = format!("UPDATE modules SET {} WHERE id = ?", fields.join(", "));

        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter().map(|p| p.as_ref()).collect();

        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update module: {}", e))?;

        Ok(())
    }

    pub fn delete_module(&self, id: &str, actor_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Soft delete: marca com deleted_at
        conn.execute(
            "UPDATE modules SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now, id],
        )
        .map_err(|e| format!("Failed to soft delete module: {}", e))?;

        // Log audit event
        let audit = crate::audit::AuditLogger::new();
        audit
            .log_event(
                conn,
                crate::audit::event_types::DELETED,
                crate::audit::entity_types::MODULE,
                id,
                None,
                Some("deleted"),
                actor_id,
                None,
            )
            .map_err(|e| format!("Failed to log delete event: {}", e))?;

        Ok(())
    }

    pub fn get_issues_by_module(&self, module_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
             .prepare(
                "SELECT id, project_id, state_id, module_id, cycle_id, epic_id, parent_id, sequence_number, 
             display_name, title, description, priority, assignee_id, reporter_id, 
             start_date, due_date, completed_at, estimate, created_at, updated_at 
             FROM issues WHERE module_id = ?1 AND deleted_at IS NULL ORDER BY sequence_number DESC",
            )
            .map_err(|e| e.to_string())?;

        let issues = stmt
            .query_map([module_id], |row| {
                Ok(Issue {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    state_id: row.get(2)?,
                    module_id: row.get(3)?,
                    cycle_id: row.get(4)?,
                    epic_id: row.get(5)?,
                    parent_id: row.get(6)?,
                    sequence_number: row.get(7)?,
                    display_name: row.get(8)?,
                    title: row.get(9)?,
                    description: row.get(10)?,
                    priority: row.get(11)?,
                    assignee_id: row.get(12)?,
                    reporter_id: row.get(13)?,
                    start_date: row.get(14)?,
                    due_date: row.get(15)?,
                    completed_at: row.get(16)?,
                    estimate: row.get(17)?,
                    created_at: row.get(18)?,
                    updated_at: row.get(19)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(issues)
    }

    pub fn get_module_stats(&self, module_id: &str) -> Result<crate::models::ModuleStats, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut by_status: std::collections::HashMap<String, i64> =
            std::collections::HashMap::new();
        let mut total_issues: i64 = 0;
        let mut completed_issues: i64 = 0;

        let mut stmt = conn
            .prepare(
                "SELECT s.state_group, COUNT(i.id) as count
                 FROM issues i
                 JOIN states s ON i.state_id = s.id
                 WHERE i.module_id = ?1 AND i.deleted_at IS NULL
                 GROUP BY s.state_group",
            )
            .map_err(|e| e.to_string())?;

        let rows = stmt
            .query_map([module_id], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, i64>(1)?))
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        for (state_group, count) in rows {
            total_issues += count;
            by_status.insert(state_group.clone(), count);
            if state_group == "completed" {
                completed_issues += count;
            }
        }

        let completion_percentage = if total_issues > 0 {
            (completed_issues as f64 / total_issues as f64) * 100.0
        } else {
            0.0
        };

        Ok(crate::models::ModuleStats {
            module_id: module_id.to_string(),
            total_issues,
            completed_issues,
            completion_percentage,
            by_status,
        })
    }

    pub fn recalculate_module_status(&self, module_id: &str) -> Result<(), String> {
        let stats = self.get_module_stats(module_id)?;

        let status = if stats.completion_percentage <= 30.0 {
            "planned"
        } else if stats.completion_percentage <= 90.0 {
            "in_progress"
        } else {
            "completed"
        };

        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        conn.execute(
            "UPDATE modules SET status = ?1, updated_at = ?2 WHERE id = ?3",
            params![status, chrono::Utc::now().timestamp_millis(), module_id],
        )
        .map_err(|e| format!("Failed to update module status: {}", e))?;

        Ok(())
    }

    // ============================================
    // QUICK LINKS OPERATIONS (from dashboard)
    // ============================================

    pub fn create_quick_link(&self, quick_link: &crate::models::QuickLink) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO quick_links (id, title, url, icon, color, order_index, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                &quick_link.id,
                &quick_link.title,
                &quick_link.url,
                &quick_link.icon,
                &quick_link.color,
                quick_link.order_index,
                quick_link.created_at,
                quick_link.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create quick link: {}", e))?;

        Ok(())
    }

    pub fn get_quick_links(&self) -> Result<Vec<crate::models::QuickLink>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, title, url, icon, color, order_index, created_at, updated_at 
             FROM quick_links ORDER BY order_index ASC, created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let quick_links = stmt
            .query_map([], |row| {
                Ok(crate::models::QuickLink {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    url: row.get(2)?,
                    icon: row.get(3)?,
                    color: row.get(4)?,
                    order_index: row.get(5)?,
                    created_at: row.get(6)?,
                    updated_at: row.get(7)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(quick_links)
    }

    pub fn update_quick_link(
        &self,
        id: &str,
        updates: &crate::models::UpdateQuickLinkDto,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(ref title) = updates.title {
            fields.push("title = ?".to_string());
            params.push(Box::new(title.clone()));
        }
        if let Some(ref url) = updates.url {
            fields.push("url = ?".to_string());
            params.push(Box::new(url.clone()));
        }
        if let Some(ref icon) = updates.icon {
            fields.push("icon = ?".to_string());
            params.push(Box::new(icon.clone()));
        }
        if let Some(ref color) = updates.color {
            fields.push("color = ?".to_string());
            params.push(Box::new(color.clone()));
        }
        if let Some(order_index) = updates.order_index {
            fields.push("order_index = ?".to_string());
            params.push(Box::new(order_index));
        }

        if fields.is_empty() {
            return Ok(());
        }

        fields.push("updated_at = ?".to_string());
        params.push(Box::new(chrono::Utc::now().timestamp_millis()));
        params.push(Box::new(id.to_string()));

        let query = format!("UPDATE quick_links SET {} WHERE id = ?", fields.join(", "));

        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter().map(|p| p.as_ref()).collect();

        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update quick link: {}", e))?;

        Ok(())
    }

    pub fn delete_quick_link(&self, id: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute("DELETE FROM quick_links WHERE id = ?1", [id])
            .map_err(|e| format!("Failed to delete quick link: {}", e))?;

        Ok(())
    }

    pub fn update_quick_links_order(&self, orders: &[(String, i64)]) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        for (id, order) in orders {
            conn.execute(
                "UPDATE quick_links SET order_index = ?1, updated_at = ?2 WHERE id = ?3",
                params![order, chrono::Utc::now().timestamp_millis(), id],
            )
            .map_err(|e| format!("Failed to update quick link order: {}", e))?;
        }

        Ok(())
    }

    // ============================================
    // CYCLE OPERATIONS
    // ============================================

    pub fn create_cycle(&self, cycle: &crate::models::Cycle) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO cycles (id, project_id, name, description, start_date, end_date, status, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                &cycle.id,
                &cycle.project_id,
                &cycle.name,
                &cycle.description,
                cycle.start_date,
                cycle.end_date,
                &cycle.status,
                cycle.created_at,
                cycle.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create cycle: {}", e))?;

        Ok(())
    }

    pub fn get_cycles(&self, project_id: &str) -> Result<Vec<crate::models::Cycle>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, name, description, start_date, end_date, status, created_at, updated_at 
             FROM cycles WHERE project_id = ?1 AND deleted_at IS NULL ORDER BY start_date DESC, created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let cycles = stmt
            .query_map([project_id], |row| {
                Ok(crate::models::Cycle {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    name: row.get(2)?,
                    description: row.get(3)?,
                    start_date: row.get(4)?,
                    end_date: row.get(5)?,
                    status: row.get(6)?,
                    created_at: row.get(7)?,
                    updated_at: row.get(8)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(cycles)
    }

    pub fn update_cycle(
        &self,
        id: &str,
        updates: &crate::models::UpdateCycleDto,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(ref name) = updates.name {
            fields.push("name = ?".to_string());
            params.push(Box::new(name.clone()));
        }
        if let Some(ref description) = updates.description {
            fields.push("description = ?".to_string());
            params.push(Box::new(description.clone()));
        }
        if let Some(start_date) = updates.start_date {
            fields.push("start_date = ?".to_string());
            params.push(Box::new(start_date));
        }
        if let Some(end_date) = updates.end_date {
            fields.push("end_date = ?".to_string());
            params.push(Box::new(end_date));
        }
        if let Some(ref status) = updates.status {
            fields.push("status = ?".to_string());
            params.push(Box::new(status.clone()));
        }

        if fields.is_empty() {
            return Ok(());
        }

        fields.push("updated_at = ?".to_string());
        params.push(Box::new(chrono::Utc::now().timestamp_millis()));
        params.push(Box::new(id.to_string()));

        let query = format!("UPDATE cycles SET {} WHERE id = ?", fields.join(", "));

        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter().map(|p| p.as_ref()).collect();

        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update cycle: {}", e))?;

        Ok(())
    }

    pub fn delete_cycle(&self, id: &str, actor_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Soft delete
        conn.execute(
            "UPDATE cycles SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now, id],
        )
        .map_err(|e| format!("Failed to soft delete cycle: {}", e))?;

        // Log audit event
        let audit = crate::audit::AuditLogger::new();
        audit
            .log_event(
                conn,
                crate::audit::event_types::DELETED,
                crate::audit::entity_types::CYCLE,
                id,
                None,
                Some("deleted"),
                actor_id,
                None,
            )
            .map_err(|e| format!("Failed to log delete event: {}", e))?;

        Ok(())
    }

    // ============================================
    // ID GENERATION (Atomic sequence counters)
    // ============================================

    /// Gera o próximo ID de Work Item (WI-42) atomicamente
    ///
    /// # Arguments
    /// * `project_id` - ID do projeto (formato PRJ-N)
    ///
    /// # Returns
    /// ID formatado (ex: "WI-42")
    pub fn generate_work_item_id(&mut self, project_id: &str) -> Result<String, String> {
        use crate::ids::EntityPrefix;

        let conn = self.conn.as_mut().ok_or("Database not initialized")?;

        // Inicia transação
        let tx = conn
            .transaction()
            .map_err(|e| format!("Failed to start transaction: {}", e))?;

        // Incrementa sequência e retorna novo valor
        let next_seq: i64 = tx.query_row(
            "UPDATE projects SET wi_sequence = wi_sequence + 1 WHERE id = ?1 RETURNING wi_sequence",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| format!("Failed to increment sequence: {}", e))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit transaction: {}", e))?;

        Ok(EntityPrefix::WorkItem.format_id(next_seq))
    }

    /// Gera o próximo ID de Módulo (MOD-5) atomicamente
    pub fn generate_module_id(&mut self, project_id: &str) -> Result<String, String> {
        use crate::ids::EntityPrefix;

        let conn = self.conn.as_mut().ok_or("Database not initialized")?;

        let tx = conn
            .transaction()
            .map_err(|e| format!("Failed to start transaction: {}", e))?;

        let next_seq: i64 = tx.query_row(
            "UPDATE projects SET mod_sequence = mod_sequence + 1 WHERE id = ?1 RETURNING mod_sequence",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| format!("Failed to increment sequence: {}", e))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit transaction: {}", e))?;

        Ok(EntityPrefix::Module.format_id(next_seq))
    }

    /// Gera o próximo ID de Ciclo (CYC-3) atomicamente
    pub fn generate_cycle_id(&mut self, project_id: &str) -> Result<String, String> {
        use crate::ids::EntityPrefix;

        let conn = self.conn.as_mut().ok_or("Database not initialized")?;

        let tx = conn
            .transaction()
            .map_err(|e| format!("Failed to start transaction: {}", e))?;

        let next_seq: i64 = tx.query_row(
            "UPDATE projects SET cyc_sequence = cyc_sequence + 1 WHERE id = ?1 RETURNING cyc_sequence",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| format!("Failed to increment sequence: {}", e))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit transaction: {}", e))?;

        Ok(EntityPrefix::Cycle.format_id(next_seq))
    }

    /// Gera o próximo ID de Epic (EPIC-1) atomicamente
    pub fn generate_epic_id(&mut self, project_id: &str) -> Result<String, String> {
        use crate::ids::EntityPrefix;

        let conn = self.conn.as_mut().ok_or("Database not initialized")?;

        let tx = conn
            .transaction()
            .map_err(|e| format!("Failed to start transaction: {}", e))?;

        let next_seq: i64 = tx.query_row(
            "UPDATE projects SET epic_sequence = epic_sequence + 1 WHERE id = ?1 RETURNING epic_sequence",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| format!("Failed to increment sequence: {}", e))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit transaction: {}", e))?;

        Ok(EntityPrefix::Epic.format_id(next_seq))
    }

    // ============================================
    // EPIC OPERATIONS
    // ============================================

    pub fn create_epic(&self, epic: &crate::models::Epic) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO epics (id, project_id, title, description, state, start_date, end_date, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                &epic.id,
                &epic.project_id,
                &epic.title,
                &epic.description,
                &epic.state,
                epic.start_date,
                epic.end_date,
                epic.created_at,
                epic.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create epic: {}", e))?;

        Ok(())
    }

    pub fn get_epics(&self, project_id: &str) -> Result<Vec<crate::models::Epic>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, title, description, state, start_date, end_date, created_at, updated_at 
                 FROM epics WHERE project_id = ?1 AND deleted_at IS NULL ORDER BY created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let epics = stmt
            .query_map([project_id], |row| {
                Ok(crate::models::Epic {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    title: row.get(2)?,
                    description: row.get(3)?,
                    state: row.get(4)?,
                    start_date: row.get(5)?,
                    end_date: row.get(6)?,
                    created_at: row.get(7)?,
                    updated_at: row.get(8)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(epics)
    }

    pub fn get_epic(&self, epic_id: &str) -> Result<Option<crate::models::Epic>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, title, description, state, start_date, end_date, created_at, updated_at 
                 FROM epics WHERE id = ?1 AND deleted_at IS NULL",
            )
            .map_err(|e| e.to_string())?;

        let epic = stmt
            .query_row([epic_id], |row| {
                Ok(crate::models::Epic {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    title: row.get(2)?,
                    description: row.get(3)?,
                    state: row.get(4)?,
                    start_date: row.get(5)?,
                    end_date: row.get(6)?,
                    created_at: row.get(7)?,
                    updated_at: row.get(8)?,
                })
            })
            .optional()
            .map_err(|e| e.to_string())?;

        Ok(epic)
    }

    pub fn update_epic(
        &self,
        epic_id: &str,
        updates: &crate::models::UpdateEpicDto,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(ref title) = updates.title {
            fields.push("title = ?".to_string());
            params.push(Box::new(title.clone()));
        }
        if let Some(ref description) = updates.description {
            fields.push("description = ?".to_string());
            params.push(Box::new(description.clone()));
        }
        if let Some(ref state) = updates.state {
            fields.push("state = ?".to_string());
            params.push(Box::new(state.clone()));
        }
        if let Some(start_date) = updates.start_date {
            fields.push("start_date = ?".to_string());
            params.push(Box::new(start_date));
        }
        if let Some(end_date) = updates.end_date {
            fields.push("end_date = ?".to_string());
            params.push(Box::new(end_date));
        }

        if fields.is_empty() {
            return Ok(());
        }

        fields.push("updated_at = ?".to_string());
        params.push(Box::new(now));
        params.push(Box::new(epic_id.to_string()));

        let query = format!("UPDATE epics SET {} WHERE id = ?", fields.join(", "));

        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter().map(|p| p.as_ref()).collect();

        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update epic: {}", e))?;

        Ok(())
    }

    pub fn delete_epic(&self, epic_id: &str, actor_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Soft delete
        conn.execute(
            "UPDATE epics SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now, epic_id],
        )
        .map_err(|e| format!("Failed to soft delete epic: {}", e))?;

        // Log audit event
        let audit = crate::audit::AuditLogger::new();
        audit
            .log_event(
                conn,
                crate::audit::event_types::DELETED,
                crate::audit::entity_types::EPIC,
                epic_id,
                None,
                Some("deleted"),
                actor_id,
                None,
            )
            .map_err(|e| format!("Failed to log delete event: {}", e))?;

        Ok(())
    }

    // ============================================
    // HIERARCHY OPERATIONS (Sub-Work Items)
    // ============================================

    pub fn move_issue_to_epic(&self, issue_id: &str, epic_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        conn.execute(
            "UPDATE issues SET epic_id = ?1, updated_at = ?2 WHERE id = ?3",
            params![epic_id, now, issue_id],
        )
        .map_err(|e| format!("Failed to move issue to epic: {}", e))?;

        Ok(())
    }

    pub fn get_issues_by_epic(&self, epic_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, state_id, module_id, cycle_id, epic_id, parent_id, sequence_number, 
                 display_name, title, description, priority, assignee_id, reporter_id, 
                 start_date, due_date, completed_at, estimate, created_at, updated_at 
                 FROM issues WHERE epic_id = ?1 AND deleted_at IS NULL ORDER BY sequence_number DESC",
            )
            .map_err(|e| e.to_string())?;

        let issues = stmt
            .query_map([epic_id], |row| {
                Ok(Issue {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    state_id: row.get(2)?,
                    module_id: row.get(3)?,
                    cycle_id: row.get(4)?,
                    epic_id: row.get(5)?,
                    parent_id: row.get(6)?,
                    sequence_number: row.get(7)?,
                    display_name: row.get(8)?,
                    title: row.get(9)?,
                    description: row.get(10)?,
                    priority: row.get(11)?,
                    assignee_id: row.get(12)?,
                    reporter_id: row.get(13)?,
                    start_date: row.get(14)?,
                    due_date: row.get(15)?,
                    completed_at: row.get(16)?,
                    estimate: row.get(17)?,
                    created_at: row.get(18)?,
                    updated_at: row.get(19)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(issues)
    }

    pub fn get_sub_issues(&self, parent_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, state_id, module_id, cycle_id, epic_id, parent_id, sequence_number, 
                 display_name, title, description, priority, assignee_id, reporter_id, 
                 start_date, due_date, completed_at, estimate, created_at, updated_at 
                 FROM issues WHERE parent_id = ?1 AND deleted_at IS NULL ORDER BY sequence_number DESC",
            )
            .map_err(|e| e.to_string())?;

        let issues = stmt
            .query_map([parent_id], |row| {
                Ok(Issue {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    state_id: row.get(2)?,
                    module_id: row.get(3)?,
                    cycle_id: row.get(4)?,
                    epic_id: row.get(5)?,
                    parent_id: row.get(6)?,
                    sequence_number: row.get(7)?,
                    display_name: row.get(8)?,
                    title: row.get(9)?,
                    description: row.get(10)?,
                    priority: row.get(11)?,
                    assignee_id: row.get(12)?,
                    reporter_id: row.get(13)?,
                    start_date: row.get(14)?,
                    due_date: row.get(15)?,
                    completed_at: row.get(16)?,
                    estimate: row.get(17)?,
                    created_at: row.get(18)?,
                    updated_at: row.get(19)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(issues)
    }

    // ============================================
    // ISSUE RELATIONS (blocks, blocked_by, relates_to, etc.)
    // ============================================

    pub fn create_issue_relation(
        &self,
        relation: &crate::models::IssueRelation,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO issue_relations (id, source_id, target_id, relation_type, created_at) 
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                &relation.id,
                &relation.source_id,
                &relation.target_id,
                &relation.relation_type,
                relation.created_at,
            ],
        )
        .map_err(|e| format!("Failed to create issue relation: {}", e))?;

        Ok(())
    }

    pub fn delete_issue_relation(&self, relation_id: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute("DELETE FROM issue_relations WHERE id = ?1", [relation_id])
            .map_err(|e| format!("Failed to delete issue relation: {}", e))?;

        Ok(())
    }

    pub fn get_issue_relations(
        &self,
        issue_id: &str,
    ) -> Result<Vec<crate::models::IssueRelation>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, source_id, target_id, relation_type, created_at 
                 FROM issue_relations 
                 WHERE source_id = ?1 OR target_id = ?1 
                 ORDER BY created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let relations = stmt
            .query_map([issue_id, issue_id], |row| {
                Ok(crate::models::IssueRelation {
                    id: row.get(0)?,
                    source_id: row.get(1)?,
                    target_id: row.get(2)?,
                    relation_type: row.get(3)?,
                    created_at: row.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(relations)
    }

    // ============================================
    // ID GENERATION FOR VIEWS AND PAGES
    // ============================================

    /// Gera o próximo ID de View (VW-1) atomicamente
    pub fn generate_view_id(&mut self, project_id: &str) -> Result<String, String> {
        use crate::ids::EntityPrefix;

        let conn = self.conn.as_mut().ok_or("Database not initialized")?;

        let tx = conn
            .transaction()
            .map_err(|e| format!("Failed to start transaction: {}", e))?;

        let next_seq: i64 = tx.query_row(
            "UPDATE projects SET view_sequence = view_sequence + 1 WHERE id = ?1 RETURNING view_sequence",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| format!("Failed to increment sequence: {}", e))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit transaction: {}", e))?;

        Ok(EntityPrefix::View.format_id(next_seq))
    }

    /// Gera o próximo ID de Page (PG-1) atomicamente
    pub fn generate_page_id(&mut self, project_id: &str) -> Result<String, String> {
        use crate::ids::EntityPrefix;

        let conn = self.conn.as_mut().ok_or("Database not initialized")?;

        let tx = conn
            .transaction()
            .map_err(|e| format!("Failed to start transaction: {}", e))?;

        let next_seq: i64 = tx.query_row(
            "UPDATE projects SET page_sequence = page_sequence + 1 WHERE id = ?1 RETURNING page_sequence",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| format!("Failed to increment sequence: {}", e))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit transaction: {}", e))?;

        Ok(EntityPrefix::Page.format_id(next_seq))
    }

    // ============================================
    // VIEW OPERATIONS
    // ============================================

    pub fn create_view(&self, view: &crate::models::View) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO views (id, project_id, name, description, view_type, layout, filters, group_by, sub_group_by, sort_by, sort_direction, is_favorite, created_by, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)",
            params![
                &view.id,
                &view.project_id,
                &view.name,
                &view.description,
                &view.view_type,
                &view.layout,
                &view.filters,
                &view.group_by,
                &view.sub_group_by,
                &view.sort_by,
                &view.sort_direction,
                view.is_favorite as i64,
                &view.created_by,
                view.created_at,
                view.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create view: {}", e))?;

        Ok(())
    }

    pub fn get_views(&self, project_id: &str) -> Result<Vec<crate::models::View>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, name, description, view_type, layout, filters, group_by, sub_group_by, sort_by, sort_direction, is_favorite, created_by, created_at, updated_at 
                 FROM views WHERE project_id = ?1 AND deleted_at IS NULL ORDER BY is_favorite DESC, created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let views = stmt
            .query_map([project_id], |row| {
                Ok(crate::models::View {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    name: row.get(2)?,
                    description: row.get(3)?,
                    view_type: row.get(4)?,
                    layout: row.get(5)?,
                    filters: row.get(6)?,
                    group_by: row.get(7)?,
                    sub_group_by: row.get(8)?,
                    sort_by: row.get(9)?,
                    sort_direction: row.get(10)?,
                    is_favorite: row.get::<_, i64>(11)? != 0,
                    created_by: row.get(12)?,
                    created_at: row.get(13)?,
                    updated_at: row.get(14)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(views)
    }

    pub fn update_view(
        &self,
        view_id: &str,
        updates: &crate::models::UpdateViewDto,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(ref name) = updates.name {
            fields.push("name = ?".to_string());
            params.push(Box::new(name.clone()));
        }
        if let Some(ref description) = updates.description {
            fields.push("description = ?".to_string());
            params.push(Box::new(description.clone()));
        }
        if let Some(ref layout) = updates.layout {
            fields.push("layout = ?".to_string());
            params.push(Box::new(layout.clone()));
        }
        if let Some(ref filters) = updates.filters {
            fields.push("filters = ?".to_string());
            params.push(Box::new(filters.clone()));
        }
        if let Some(ref group_by) = updates.group_by {
            fields.push("group_by = ?".to_string());
            params.push(Box::new(group_by.clone()));
        }
        if let Some(ref sub_group_by) = updates.sub_group_by {
            fields.push("sub_group_by = ?".to_string());
            params.push(Box::new(sub_group_by.clone()));
        }
        if let Some(ref sort_by) = updates.sort_by {
            fields.push("sort_by = ?".to_string());
            params.push(Box::new(sort_by.clone()));
        }
        if let Some(ref sort_direction) = updates.sort_direction {
            fields.push("sort_direction = ?".to_string());
            params.push(Box::new(sort_direction.clone()));
        }
        if let Some(is_favorite) = updates.is_favorite {
            fields.push("is_favorite = ?".to_string());
            params.push(Box::new(is_favorite as i64));
        }

        if fields.is_empty() {
            return Ok(());
        }

        fields.push("updated_at = ?".to_string());
        params.push(Box::new(now));
        params.push(Box::new(view_id.to_string()));

        let query = format!("UPDATE views SET {} WHERE id = ?", fields.join(", "));

        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter().map(|p| p.as_ref()).collect();

        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update view: {}", e))?;

        Ok(())
    }

    pub fn delete_view(&self, view_id: &str, actor_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Soft delete
        conn.execute(
            "UPDATE views SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now, view_id],
        )
        .map_err(|e| format!("Failed to soft delete view: {}", e))?;

        // Log audit event
        let audit = crate::audit::AuditLogger::new();
        audit
            .log_event(
                conn,
                crate::audit::event_types::DELETED,
                crate::audit::entity_types::VIEW,
                view_id,
                None,
                Some("deleted"),
                actor_id,
                None,
            )
            .map_err(|e| format!("Failed to log delete event: {}", e))?;

        Ok(())
    }

    // ============================================
    // PAGE OPERATIONS
    // ============================================

    pub fn create_page(&self, page: &crate::models::Page) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        conn.execute(
            "INSERT INTO pages (id, project_id, parent_id, title, content, page_type, visibility, mentions, created_by, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                &page.id,
                &page.project_id,
                &page.parent_id,
                &page.title,
                &page.content,
                &page.page_type,
                &page.visibility,
                &page.mentions,
                &page.created_by,
                page.created_at,
                page.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to create page: {}", e))?;

        Ok(())
    }

    pub fn get_pages(&self, project_id: &str) -> Result<Vec<crate::models::Page>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, parent_id, title, content, page_type, visibility, mentions, created_by, created_at, updated_at 
                 FROM pages WHERE project_id = ?1 AND deleted_at IS NULL AND parent_id IS NULL ORDER BY created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let pages = stmt
            .query_map([project_id], |row| {
                Ok(crate::models::Page {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    parent_id: row.get(2)?,
                    title: row.get(3)?,
                    content: row.get(4)?,
                    page_type: row.get(5)?,
                    visibility: row.get(6)?,
                    mentions: row.get(7)?,
                    created_by: row.get(8)?,
                    created_at: row.get(9)?,
                    updated_at: row.get(10)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(pages)
    }

    pub fn get_page_children(&self, parent_id: &str) -> Result<Vec<crate::models::Page>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, parent_id, title, content, page_type, visibility, mentions, created_by, created_at, updated_at 
                 FROM pages WHERE parent_id = ?1 AND deleted_at IS NULL ORDER BY created_at DESC",
            )
            .map_err(|e| e.to_string())?;

        let pages = stmt
            .query_map([parent_id], |row| {
                Ok(crate::models::Page {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    parent_id: row.get(2)?,
                    title: row.get(3)?,
                    content: row.get(4)?,
                    page_type: row.get(5)?,
                    visibility: row.get(6)?,
                    mentions: row.get(7)?,
                    created_by: row.get(8)?,
                    created_at: row.get(9)?,
                    updated_at: row.get(10)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(pages)
    }

    pub fn update_page(
        &self,
        page_id: &str,
        updates: &crate::models::UpdatePageDto,
    ) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        let mut fields = Vec::new();
        let mut params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(ref title) = updates.title {
            fields.push("title = ?".to_string());
            params.push(Box::new(title.clone()));
        }
        if let Some(ref content) = updates.content {
            fields.push("content = ?".to_string());
            params.push(Box::new(content.clone()));
        }
        if let Some(ref page_type) = updates.page_type {
            fields.push("page_type = ?".to_string());
            params.push(Box::new(page_type.clone()));
        }
        if let Some(ref visibility) = updates.visibility {
            fields.push("visibility = ?".to_string());
            params.push(Box::new(visibility.clone()));
        }
        if let Some(ref mentions) = updates.mentions {
            fields.push("mentions = ?".to_string());
            params.push(Box::new(mentions.clone()));
        }

        if fields.is_empty() {
            return Ok(());
        }

        fields.push("updated_at = ?".to_string());
        params.push(Box::new(now));
        params.push(Box::new(page_id.to_string()));

        let query = format!("UPDATE pages SET {} WHERE id = ?", fields.join(", "));

        let param_refs: Vec<&dyn rusqlite::ToSql> = params.iter().map(|p| p.as_ref()).collect();

        conn.execute(&query, &param_refs[..])
            .map_err(|e| format!("Failed to update page: {}", e))?;

        Ok(())
    }

    pub fn delete_page(&self, page_id: &str, actor_id: Option<&str>) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Soft delete
        conn.execute(
            "UPDATE pages SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2",
            params![now, page_id],
        )
        .map_err(|e| format!("Failed to soft delete page: {}", e))?;

        // Log audit event
        let audit = crate::audit::AuditLogger::new();
        audit
            .log_event(
                conn,
                crate::audit::event_types::DELETED,
                crate::audit::entity_types::PAGE,
                page_id,
                None,
                Some("deleted"),
                actor_id,
                None,
            )
            .map_err(|e| format!("Failed to log delete event: {}", e))?;

        Ok(())
    }

    // ============================================
    // CYCLE ADVANCED OPERATIONS
    // ============================================

    /// Busca o Cycle ativo baseado na data atual
    pub fn get_active_cycle(
        &self,
        project_id: &str,
    ) -> Result<Option<crate::models::Cycle>, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, name, description, start_date, end_date, status, created_at, updated_at 
                 FROM cycles 
                 WHERE project_id = ?1 
                   AND deleted_at IS NULL
                   AND start_date <= ?2 
                   AND end_date >= ?2
                   AND status = 'active'
                 LIMIT 1",
            )
            .map_err(|e| e.to_string())?;

        let cycle = stmt
            .query_row(params![project_id, now], |row| {
                Ok(crate::models::Cycle {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    name: row.get(2)?,
                    description: row.get(3)?,
                    start_date: row.get(4)?,
                    end_date: row.get(5)?,
                    status: row.get(6)?,
                    created_at: row.get(7)?,
                    updated_at: row.get(8)?,
                })
            })
            .optional()
            .map_err(|e| e.to_string())?;

        Ok(cycle)
    }

    /// Atualiza status dos Cycles baseado nas datas (chamar periodicamente)
    pub fn update_cycles_status(&self, project_id: &str) -> Result<(), String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        // Cycles que começaram mas ainda estão 'upcoming' -> 'active'
        conn.execute(
            "UPDATE cycles 
             SET status = 'active', updated_at = ?1
             WHERE project_id = ?2 
               AND status = 'upcoming' 
               AND start_date <= ?1
               AND deleted_at IS NULL",
            params![now, project_id],
        )
        .map_err(|e| format!("Failed to activate cycles: {}", e))?;

        // Cycles que terminaram mas ainda estão 'active' -> 'completed'
        conn.execute(
            "UPDATE cycles 
             SET status = 'completed', updated_at = ?1
             WHERE project_id = ?2 
               AND status = 'active' 
               AND end_date < ?1
               AND deleted_at IS NULL",
            params![now, project_id],
        )
        .map_err(|e| format!("Failed to complete cycles: {}", e))?;

        Ok(())
    }

    /// Busca estatísticas do Cycle (burn-down)
    pub fn get_cycle_stats(&self, cycle_id: &str) -> Result<crate::models::CycleStats, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        let total_issues: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM issues WHERE cycle_id = ?1 AND deleted_at IS NULL",
                [cycle_id],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?;

        let completed_issues: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM issues 
                 WHERE cycle_id = ?1 
                   AND deleted_at IS NULL
                   AND state_id IN (SELECT id FROM states WHERE state_group = 'completed')",
                [cycle_id],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?;

        let in_progress_issues: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM issues 
                 WHERE cycle_id = ?1 
                   AND deleted_at IS NULL
                   AND state_id IN (SELECT id FROM states WHERE state_group = 'started')",
                [cycle_id],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?;

        let completion_percentage = if total_issues > 0 {
            (completed_issues as f64 / total_issues as f64) * 100.0
        } else {
            0.0
        };

        // Buscar infos do cycle para calcular dias restantes
        let (start_date, end_date): (Option<i64>, Option<i64>) = conn
            .query_row(
                "SELECT start_date, end_date FROM cycles WHERE id = ?1",
                [cycle_id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .map_err(|e| e.to_string())?;

        let now = chrono::Utc::now().timestamp_millis();
        let days_remaining = if let (Some(start), Some(end)) = (start_date, end_date) {
            let total_duration = end - start;
            let elapsed = now - start;
            let remaining = end - now;

            if remaining > 0 {
                Some((remaining / (1000 * 60 * 60 * 24)) as i32)
            } else {
                Some(0)
            }
        } else {
            None
        };

        Ok(crate::models::CycleStats {
            cycle_id: cycle_id.to_string(),
            total_issues,
            completed_issues,
            in_progress_issues,
            completion_percentage,
            days_remaining,
        })
    }

    /// Move issues pendentes do cycle atual para o próximo
    pub fn move_pending_to_next_cycle(
        &self,
        from_cycle_id: &str,
        to_cycle_id: &str,
    ) -> Result<usize, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;
        let now = chrono::Utc::now().timestamp_millis();

        let count = conn
            .execute(
                "UPDATE issues 
             SET cycle_id = ?1, updated_at = ?2
             WHERE cycle_id = ?3 
               AND deleted_at IS NULL
               AND state_id NOT IN (SELECT id FROM states WHERE state_group = 'completed')",
                params![to_cycle_id, now, from_cycle_id],
            )
            .map_err(|e| format!("Failed to move pending issues: {}", e))?;

        Ok(count)
    }

    // ============================================
    // MODULE ADVANCED OPERATIONS
    // ============================================

    /// Busca progresso detalhado do módulo
    pub fn get_module_progress(
        &self,
        module_id: &str,
    ) -> Result<crate::models::ModuleProgress, String> {
        let conn = self.conn.as_ref().ok_or("Database not initialized")?;

        // Buscar infos do módulo
        let (name, status): (String, String) = conn
            .query_row(
                "SELECT name, status FROM modules WHERE id = ?1",
                [module_id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .map_err(|e| e.to_string())?;

        // Contar issues por estado
        let mut stmt = conn
            .prepare(
                "SELECT s.state_group, COUNT(i.id) as count, COALESCE(SUM(i.estimate), 0) as estimate
                 FROM issues i
                 JOIN states s ON i.state_id = s.id
                 WHERE i.module_id = ?1 AND i.deleted_at IS NULL
                 GROUP BY s.state_group",
            )
            .map_err(|e| e.to_string())?;

        let mut by_status: std::collections::HashMap<String, i64> =
            std::collections::HashMap::new();
        let mut total_estimate: i64 = 0;
        let mut completed_estimate: i64 = 0;

        let rows = stmt
            .query_map([module_id], |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, i64>(1)?,
                    row.get::<_, i64>(2)?,
                ))
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        for (state_group, count, estimate) in rows {
            by_status.insert(state_group.clone(), count);
            total_estimate += estimate;
            if state_group == "completed" {
                completed_estimate += estimate;
            }
        }

        let total_issues: i64 = by_status.values().sum();
        let completed_issues = by_status.get("completed").copied().unwrap_or(0);

        let completion_percentage = if total_issues > 0 {
            (completed_issues as f64 / total_issues as f64) * 100.0
        } else {
            0.0
        };

        let estimate_completion_percentage = if total_estimate > 0 {
            (completed_estimate as f64 / total_estimate as f64) * 100.0
        } else {
            0.0
        };

        // Determinar status automático baseado no progresso
        let suggested_status = if completion_percentage <= 10.0 {
            "planned"
        } else if completion_percentage >= 100.0 {
            "completed"
        } else {
            "in_progress"
        };

        Ok(crate::models::ModuleProgress {
            module_id: module_id.to_string(),
            name,
            current_status: status,
            suggested_status: suggested_status.to_string(),
            total_issues,
            completed_issues,
            completion_percentage,
            total_estimate,
            completed_estimate,
            estimate_completion_percentage,
            by_status,
        })
    }

    /// Atualiza status do módulo baseado no progresso real
    pub fn auto_update_module_status(&self, module_id: &str) -> Result<String, String> {
        let progress = self.get_module_progress(module_id)?;

        if progress.current_status != progress.suggested_status {
            let conn = self.conn.as_ref().ok_or("Database not initialized")?;
            let now = chrono::Utc::now().timestamp_millis();

            conn.execute(
                "UPDATE modules SET status = ?1, updated_at = ?2 WHERE id = ?3",
                params![&progress.suggested_status, now, module_id],
            )
            .map_err(|e| format!("Failed to update module status: {}", e))?;

            Ok(progress.suggested_status)
        } else {
            Ok(progress.current_status)
        }
    }

    // Testing specific method to allow creating an in-memory DB for tests
    #[cfg(test)]
    pub fn new_in_memory() -> Result<Self, String> {
        let conn = rusqlite::Connection::open_in_memory().map_err(|e| e.to_string())?;
        let mut db = Self { conn: Some(conn) };
        db.create_tables()?;
        Ok(db)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::*;

    #[test]
    fn test_create_and_get_issues_by_state_bug_verification() {
        let mut db = Database::new_in_memory().expect("Failed to init in-memory DB");

        // Setup Workspace & Project
        let conn = db.conn.as_ref().unwrap();
        conn.execute(
            "INSERT INTO workspaces (id, name, slug) VALUES ('ws-1', 'Test WS', 'test-ws')",
            [],
        )
        .unwrap();

        let project = Project {
            id: "prj-1".to_string(),
            workspace_id: "ws-1".to_string(),
            name: "Test Project".to_string(),
            slug: "test-proj".to_string(),
            identifier: "TEST".to_string(),
            description: None,
            icon: None,
            color: None,
            created_at: 0,
            updated_at: 0,
        };
        db.create_project(&project)
            .expect("Failed to create project");

        // Setup State
        conn.execute(
            "INSERT INTO states (id, project_id, name, color, order_index, state_group) VALUES ('state-1', 'prj-1', 'Backlog', 'gray', 0, 'backlog')", 
            []
        ).unwrap();

        // Test Issue Creation
        let issue = Issue {
            id: "WI-1".to_string(),
            project_id: "prj-1".to_string(),
            state_id: "state-1".to_string(),
            sequence_number: 1,
            display_name: "WI-1".to_string(),
            title: "Super Critical Bug Verification".to_string(),
            description: Some("Description here".to_string()),
            module_id: None,
            cycle_id: None,
            epic_id: None,
            parent_id: None,
            priority: "high".to_string(),
            assignee_id: None,
            reporter_id: "user".to_string(),
            start_date: None,
            due_date: None,
            completed_at: None,
            estimate: None,
            created_at: 0,
            updated_at: 0,
        };
        db.create_issue(&issue).expect("Failed to create issue");

        // Verify Get Issues By State
        let issues = db
            .get_issues_by_state("state-1")
            .expect("Failed to get issues");
        assert_eq!(issues.len(), 1);
        let fetched = &issues[0];

        assert_eq!(
            fetched.title, "Super Critical Bug Verification",
            "Title field is mapped incorrectly!"
        );
        assert_eq!(fetched.display_name, "WI-1", "Display Name is wrong");
        assert_eq!(
            fetched.description,
            Some("Description here".to_string()),
            "Description is wrong"
        );
    }
}
