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

        conn.execute("PRAGMA foreign_keys = ON", [])
            .map_err(|e| e.to_string())?;
        conn.execute("PRAGMA journal_mode = WAL", [])
            .map_err(|e| e.to_string())?;

        self.conn = Some(conn);
        self.create_tables()?;

        Ok(())
    }

    fn conn(&self) -> Result<&Connection, String> {
        self.conn.as_ref().ok_or_else(|| "Database not initialized".to_string())
    }

    // ============================================
    // SCHEMA CREATION
    // ============================================

    fn create_tables(&self) -> Result<(), String> {
        let conn = self.conn()?;

        conn.execute_batch("
            -- Workspaces
            CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                description TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            -- Projects
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                slug TEXT NOT NULL,
                description TEXT,
                icon TEXT,
                cover_color TEXT,
                sequence_counter INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                UNIQUE(workspace_id, slug)
            );

            CREATE INDEX IF NOT EXISTS idx_projects_workspace ON projects(workspace_id);

            -- States (per-project workflow)
            CREATE TABLE IF NOT EXISTS states (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                color TEXT NOT NULL DEFAULT '#6b7280',
                state_group TEXT NOT NULL CHECK(state_group IN ('backlog', 'unstarted', 'started', 'completed', 'cancelled')),
                sort_order INTEGER DEFAULT 0,
                is_default INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_states_project ON states(project_id);

            -- Labels (per-project)
            CREATE TABLE IF NOT EXISTS labels (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                color TEXT NOT NULL DEFAULT '#6b7280',
                sort_order INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_labels_project ON labels(project_id);

            -- Issues (main work items)
            CREATE TABLE IF NOT EXISTS issues (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                state_id TEXT REFERENCES states(id) ON DELETE SET NULL,
                parent_id TEXT REFERENCES issues(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                description_json TEXT,
                priority TEXT CHECK(priority IN ('urgent', 'high', 'medium', 'low', 'none')) DEFAULT 'none',
                sequence_id INTEGER NOT NULL,
                start_date INTEGER,
                due_date INTEGER,
                completed_at INTEGER,
                sort_order INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_issues_project ON issues(project_id);
            CREATE INDEX IF NOT EXISTS idx_issues_state ON issues(state_id);
            CREATE INDEX IF NOT EXISTS idx_issues_parent ON issues(parent_id);
            CREATE INDEX IF NOT EXISTS idx_issues_priority ON issues(priority);
            CREATE INDEX IF NOT EXISTS idx_issues_due_date ON issues(due_date);
            CREATE INDEX IF NOT EXISTS idx_issues_sequence ON issues(project_id, sequence_id);

            -- Issue-Label junction
            CREATE TABLE IF NOT EXISTS issue_labels (
                issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                label_id TEXT NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
                PRIMARY KEY (issue_id, label_id)
            );

            -- Cycles (Sprints)
            CREATE TABLE IF NOT EXISTS cycles (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                description TEXT,
                start_date INTEGER,
                end_date INTEGER,
                status TEXT CHECK(status IN ('draft', 'active', 'completed')) DEFAULT 'draft',
                sort_order INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_cycles_project ON cycles(project_id);

            -- Cycle-Issue junction
            CREATE TABLE IF NOT EXISTS cycle_issues (
                cycle_id TEXT NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
                issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                PRIMARY KEY (cycle_id, issue_id)
            );

            -- Modules (feature grouping)
            CREATE TABLE IF NOT EXISTS modules (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                description TEXT,
                status TEXT CHECK(status IN ('backlog', 'planned', 'in_progress', 'completed', 'cancelled')) DEFAULT 'backlog',
                start_date INTEGER,
                target_date INTEGER,
                sort_order INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_modules_project ON modules(project_id);

            -- Module-Issue junction
            CREATE TABLE IF NOT EXISTS module_issues (
                module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
                issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
                PRIMARY KEY (module_id, issue_id)
            );

            -- Pages (Notion-style wiki)
            CREATE TABLE IF NOT EXISTS pages (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                parent_id TEXT REFERENCES pages(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                content_json TEXT,
                icon TEXT,
                is_favorite INTEGER DEFAULT 0,
                sort_order INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_pages_project ON pages(project_id);
            CREATE INDEX IF NOT EXISTS idx_pages_parent ON pages(parent_id);

            -- Page links (wiki backlinks)
            CREATE TABLE IF NOT EXISTS page_links (
                source_page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
                target_page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL,
                PRIMARY KEY (source_page_id, target_page_id)
            );

            -- Views (saved filters)
            CREATE TABLE IF NOT EXISTS views (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                view_type TEXT NOT NULL CHECK(view_type IN ('list', 'board', 'table', 'calendar')),
                filters_json TEXT DEFAULT '{}',
                sort_json TEXT DEFAULT '[]',
                group_by TEXT,
                is_default INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_views_project ON views(project_id);
        ").map_err(|e| format!("Failed to create tables: {}", e))?;

        Ok(())
    }

    // ============================================
    // WORKSPACE CRUD
    // ============================================

    pub fn insert_workspace(&self, w: &Workspace) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO workspaces (id, name, slug, description, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(id) DO UPDATE SET name=excluded.name, slug=excluded.slug,
               description=excluded.description, updated_at=excluded.updated_at",
            params![w.id, w.name, w.slug, w.description, w.created_at, w.updated_at],
        ).map_err(|e| format!("Failed to insert workspace: {}", e))?;
        Ok(())
    }

    pub fn get_workspace(&self, id: &str) -> Result<Option<Workspace>, String> {
        let conn = self.conn()?;
        conn.query_row(
            "SELECT id, name, slug, description, created_at, updated_at FROM workspaces WHERE id = ?1",
            [id],
            |row| Ok(Workspace {
                id: row.get(0)?, name: row.get(1)?, slug: row.get(2)?,
                description: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)?,
            }),
        ).optional().map_err(|e| e.to_string())
    }

    pub fn get_all_workspaces(&self) -> Result<Vec<Workspace>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, slug, description, created_at, updated_at FROM workspaces ORDER BY created_at ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([], |row| Ok(Workspace {
            id: row.get(0)?, name: row.get(1)?, slug: row.get(2)?,
            description: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)?,
        })).map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_workspace(&self, w: &Workspace) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE workspaces SET name=?1, slug=?2, description=?3, updated_at=?4 WHERE id=?5",
            params![w.name, w.slug, w.description, w.updated_at, w.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_workspace(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM workspaces WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    // ============================================
    // PROJECT CRUD
    // ============================================

    pub fn insert_project(&self, p: &Project) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO projects (id, workspace_id, name, slug, description, icon, cover_color, sequence_counter, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![p.id, p.workspace_id, p.name, p.slug, p.description, p.icon, p.cover_color, p.sequence_counter, p.created_at, p.updated_at],
        ).map_err(|e| format!("Failed to insert project: {}", e))?;
        Ok(())
    }

    pub fn get_project(&self, id: &str) -> Result<Option<Project>, String> {
        let conn = self.conn()?;
        conn.query_row(
            "SELECT id, workspace_id, name, slug, description, icon, cover_color, sequence_counter, created_at, updated_at
             FROM projects WHERE id = ?1",
            [id], Self::row_to_project,
        ).optional().map_err(|e| e.to_string())
    }

    pub fn get_workspace_projects(&self, workspace_id: &str) -> Result<Vec<Project>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, workspace_id, name, slug, description, icon, cover_color, sequence_counter, created_at, updated_at
             FROM projects WHERE workspace_id = ?1 ORDER BY created_at ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([workspace_id], Self::row_to_project)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_project(&self, p: &Project) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE projects SET name=?1, slug=?2, description=?3, icon=?4, cover_color=?5, updated_at=?6 WHERE id=?7",
            params![p.name, p.slug, p.description, p.icon, p.cover_color, p.updated_at, p.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_project(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM projects WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn increment_sequence(&self, project_id: &str) -> Result<i64, String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE projects SET sequence_counter = sequence_counter + 1 WHERE id = ?1",
            [project_id],
        ).map_err(|e| e.to_string())?;
        let counter: i64 = conn.query_row(
            "SELECT sequence_counter FROM projects WHERE id = ?1",
            [project_id],
            |row| row.get(0),
        ).map_err(|e| e.to_string())?;
        Ok(counter)
    }

    fn row_to_project(row: &Row) -> Result<Project, rusqlite::Error> {
        Ok(Project {
            id: row.get(0)?, workspace_id: row.get(1)?, name: row.get(2)?,
            slug: row.get(3)?, description: row.get(4)?, icon: row.get(5)?,
            cover_color: row.get(6)?, sequence_counter: row.get(7)?,
            created_at: row.get(8)?, updated_at: row.get(9)?,
        })
    }

    // ============================================
    // STATE CRUD
    // ============================================

    pub fn insert_state(&self, s: &State) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO states (id, project_id, name, color, state_group, sort_order, is_default, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![s.id, s.project_id, s.name, s.color, s.state_group.as_str(), s.sort_order, s.is_default as i32, s.created_at, s.updated_at],
        ).map_err(|e| format!("Failed to insert state: {}", e))?;
        Ok(())
    }

    pub fn get_project_states(&self, project_id: &str) -> Result<Vec<State>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, name, color, state_group, sort_order, is_default, created_at, updated_at
             FROM states WHERE project_id = ?1 ORDER BY sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([project_id], Self::row_to_state)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_state(&self, s: &State) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE states SET name=?1, color=?2, state_group=?3, sort_order=?4, is_default=?5, updated_at=?6 WHERE id=?7",
            params![s.name, s.color, s.state_group.as_str(), s.sort_order, s.is_default as i32, s.updated_at, s.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_state(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM states WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    fn row_to_state(row: &Row) -> Result<State, rusqlite::Error> {
        Ok(State {
            id: row.get(0)?, project_id: row.get(1)?, name: row.get(2)?,
            color: row.get(3)?, state_group: StateGroup::from_str(&row.get::<_, String>(4)?),
            sort_order: row.get(5)?, is_default: row.get::<_, i32>(6)? != 0,
            created_at: row.get(7)?, updated_at: row.get(8)?,
        })
    }

    // ============================================
    // LABEL CRUD
    // ============================================

    pub fn insert_label(&self, l: &Label) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO labels (id, project_id, name, color, sort_order, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![l.id, l.project_id, l.name, l.color, l.sort_order, l.created_at, l.updated_at],
        ).map_err(|e| format!("Failed to insert label: {}", e))?;
        Ok(())
    }

    pub fn get_project_labels(&self, project_id: &str) -> Result<Vec<Label>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, name, color, sort_order, created_at, updated_at
             FROM labels WHERE project_id = ?1 ORDER BY sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([project_id], |row| Ok(Label {
            id: row.get(0)?, project_id: row.get(1)?, name: row.get(2)?,
            color: row.get(3)?, sort_order: row.get(4)?,
            created_at: row.get(5)?, updated_at: row.get(6)?,
        })).map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_label(&self, l: &Label) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE labels SET name=?1, color=?2, sort_order=?3, updated_at=?4 WHERE id=?5",
            params![l.name, l.color, l.sort_order, l.updated_at, l.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_label(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM labels WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    // ============================================
    // ISSUE CRUD
    // ============================================

    pub fn insert_issue(&self, i: &Issue) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO issues (id, project_id, state_id, parent_id, title, description_json, priority, sequence_id, start_date, due_date, completed_at, sort_order, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
            params![
                i.id, i.project_id, i.state_id, i.parent_id, i.title, i.description_json,
                i.priority.as_str(), i.sequence_id, i.start_date, i.due_date,
                i.completed_at, i.sort_order, i.created_at, i.updated_at
            ],
        ).map_err(|e| format!("Failed to insert issue: {}", e))?;
        Ok(())
    }

    pub fn get_issue(&self, id: &str) -> Result<Option<Issue>, String> {
        let conn = self.conn()?;
        conn.query_row(
            "SELECT id, project_id, state_id, parent_id, title, description_json, priority, sequence_id, start_date, due_date, completed_at, sort_order, created_at, updated_at
             FROM issues WHERE id = ?1",
            [id], Self::row_to_issue,
        ).optional().map_err(|e| e.to_string())
    }

    pub fn get_project_issues(&self, project_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, state_id, parent_id, title, description_json, priority, sequence_id, start_date, due_date, completed_at, sort_order, created_at, updated_at
             FROM issues WHERE project_id = ?1 AND parent_id IS NULL ORDER BY sort_order ASC, created_at DESC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([project_id], Self::row_to_issue)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn get_issues_by_state(&self, project_id: &str, state_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, state_id, parent_id, title, description_json, priority, sequence_id, start_date, due_date, completed_at, sort_order, created_at, updated_at
             FROM issues WHERE project_id = ?1 AND state_id = ?2 AND parent_id IS NULL ORDER BY sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map(params![project_id, state_id], Self::row_to_issue)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn get_sub_issues(&self, parent_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, state_id, parent_id, title, description_json, priority, sequence_id, start_date, due_date, completed_at, sort_order, created_at, updated_at
             FROM issues WHERE parent_id = ?1 ORDER BY sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([parent_id], Self::row_to_issue)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_issue(&self, i: &Issue) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE issues SET state_id=?1, parent_id=?2, title=?3, description_json=?4,
             priority=?5, start_date=?6, due_date=?7, completed_at=?8, sort_order=?9, updated_at=?10
             WHERE id=?11",
            params![
                i.state_id, i.parent_id, i.title, i.description_json,
                i.priority.as_str(), i.start_date, i.due_date,
                i.completed_at, i.sort_order, i.updated_at, i.id
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_issue(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM issues WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn search_issues(&self, project_id: &str, query: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn()?;
        let pattern = format!("%{}%", query);
        let mut stmt = conn.prepare(
            "SELECT id, project_id, state_id, parent_id, title, description_json, priority, sequence_id, start_date, due_date, completed_at, sort_order, created_at, updated_at
             FROM issues WHERE project_id = ?1 AND title LIKE ?2 ORDER BY updated_at DESC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map(params![project_id, pattern], Self::row_to_issue)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn get_issue_with_details(&self, issue_id: &str) -> Result<Option<IssueWithDetails>, String> {
        let issue = match self.get_issue(issue_id)? {
            Some(i) => i,
            None => return Ok(None),
        };

        let state = if let Some(ref sid) = issue.state_id {
            let conn = self.conn()?;
            conn.query_row(
                "SELECT id, project_id, name, color, state_group, sort_order, is_default, created_at, updated_at
                 FROM states WHERE id = ?1",
                [sid], Self::row_to_state,
            ).optional().map_err(|e| e.to_string())?
        } else {
            None
        };

        let labels = self.get_issue_labels(&issue.id)?;

        let conn = self.conn()?;
        let sub_count: i32 = conn.query_row(
            "SELECT COUNT(*) FROM issues WHERE parent_id = ?1",
            [&issue.id], |row| row.get(0),
        ).map_err(|e| e.to_string())?;

        let project_slug: String = conn.query_row(
            "SELECT slug FROM projects WHERE id = ?1",
            [&issue.project_id], |row| row.get(0),
        ).map_err(|e| e.to_string())?;

        Ok(Some(IssueWithDetails {
            issue,
            state,
            labels,
            sub_issue_count: sub_count,
            project_slug,
        }))
    }

    fn row_to_issue(row: &Row) -> Result<Issue, rusqlite::Error> {
        Ok(Issue {
            id: row.get(0)?, project_id: row.get(1)?, state_id: row.get(2)?,
            parent_id: row.get(3)?, title: row.get(4)?, description_json: row.get(5)?,
            priority: Priority::from_str(&row.get::<_, String>(6)?),
            sequence_id: row.get(7)?, start_date: row.get(8)?, due_date: row.get(9)?,
            completed_at: row.get(10)?, sort_order: row.get(11)?,
            created_at: row.get(12)?, updated_at: row.get(13)?,
        })
    }

    // ============================================
    // ISSUE-LABEL JUNCTION
    // ============================================

    pub fn add_issue_label(&self, issue_id: &str, label_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT OR IGNORE INTO issue_labels (issue_id, label_id) VALUES (?1, ?2)",
            params![issue_id, label_id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn remove_issue_label(&self, issue_id: &str, label_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "DELETE FROM issue_labels WHERE issue_id = ?1 AND label_id = ?2",
            params![issue_id, label_id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_issue_labels(&self, issue_id: &str) -> Result<Vec<Label>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT l.id, l.project_id, l.name, l.color, l.sort_order, l.created_at, l.updated_at
             FROM labels l JOIN issue_labels il ON l.id = il.label_id
             WHERE il.issue_id = ?1 ORDER BY l.sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([issue_id], |row| Ok(Label {
            id: row.get(0)?, project_id: row.get(1)?, name: row.get(2)?,
            color: row.get(3)?, sort_order: row.get(4)?,
            created_at: row.get(5)?, updated_at: row.get(6)?,
        })).map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    // ============================================
    // CYCLE CRUD
    // ============================================

    pub fn insert_cycle(&self, c: &Cycle) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO cycles (id, project_id, name, description, start_date, end_date, status, sort_order, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![c.id, c.project_id, c.name, c.description, c.start_date, c.end_date, c.status.as_str(), c.sort_order, c.created_at, c.updated_at],
        ).map_err(|e| format!("Failed to insert cycle: {}", e))?;
        Ok(())
    }

    pub fn get_project_cycles(&self, project_id: &str) -> Result<Vec<Cycle>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, name, description, start_date, end_date, status, sort_order, created_at, updated_at
             FROM cycles WHERE project_id = ?1 ORDER BY sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([project_id], Self::row_to_cycle)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_cycle(&self, c: &Cycle) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE cycles SET name=?1, description=?2, start_date=?3, end_date=?4, status=?5, sort_order=?6, updated_at=?7 WHERE id=?8",
            params![c.name, c.description, c.start_date, c.end_date, c.status.as_str(), c.sort_order, c.updated_at, c.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_cycle(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM cycles WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn add_issue_to_cycle(&self, cycle_id: &str, issue_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT OR IGNORE INTO cycle_issues (cycle_id, issue_id) VALUES (?1, ?2)",
            params![cycle_id, issue_id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn remove_issue_from_cycle(&self, cycle_id: &str, issue_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "DELETE FROM cycle_issues WHERE cycle_id = ?1 AND issue_id = ?2",
            params![cycle_id, issue_id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_cycle_issues(&self, cycle_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT i.id, i.project_id, i.state_id, i.parent_id, i.title, i.description_json, i.priority, i.sequence_id, i.start_date, i.due_date, i.completed_at, i.sort_order, i.created_at, i.updated_at
             FROM issues i JOIN cycle_issues ci ON i.id = ci.issue_id
             WHERE ci.cycle_id = ?1 ORDER BY i.sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([cycle_id], Self::row_to_issue)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn get_cycle_with_meta(&self, cycle_id: &str) -> Result<Option<CycleWithMeta>, String> {
        let conn = self.conn()?;
        let cycle = conn.query_row(
            "SELECT id, project_id, name, description, start_date, end_date, status, sort_order, created_at, updated_at
             FROM cycles WHERE id = ?1",
            [cycle_id], Self::row_to_cycle,
        ).optional().map_err(|e| e.to_string())?;

        match cycle {
            None => Ok(None),
            Some(c) => {
                let total: i32 = conn.query_row(
                    "SELECT COUNT(*) FROM cycle_issues WHERE cycle_id = ?1",
                    [cycle_id], |row| row.get(0),
                ).map_err(|e| e.to_string())?;
                let completed: i32 = conn.query_row(
                    "SELECT COUNT(*) FROM cycle_issues ci
                     JOIN issues i ON ci.issue_id = i.id
                     JOIN states s ON i.state_id = s.id
                     WHERE ci.cycle_id = ?1 AND s.state_group = 'completed'",
                    [cycle_id], |row| row.get(0),
                ).map_err(|e| e.to_string())?;
                Ok(Some(CycleWithMeta { cycle: c, total_issues: total, completed_issues: completed }))
            }
        }
    }

    fn row_to_cycle(row: &Row) -> Result<Cycle, rusqlite::Error> {
        Ok(Cycle {
            id: row.get(0)?, project_id: row.get(1)?, name: row.get(2)?,
            description: row.get(3)?, start_date: row.get(4)?, end_date: row.get(5)?,
            status: CycleStatus::from_str(&row.get::<_, String>(6)?),
            sort_order: row.get(7)?, created_at: row.get(8)?, updated_at: row.get(9)?,
        })
    }

    // ============================================
    // MODULE CRUD
    // ============================================

    pub fn insert_module(&self, m: &Module) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO modules (id, project_id, name, description, status, start_date, target_date, sort_order, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![m.id, m.project_id, m.name, m.description, m.status.as_str(), m.start_date, m.target_date, m.sort_order, m.created_at, m.updated_at],
        ).map_err(|e| format!("Failed to insert module: {}", e))?;
        Ok(())
    }

    pub fn get_project_modules(&self, project_id: &str) -> Result<Vec<Module>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, name, description, status, start_date, target_date, sort_order, created_at, updated_at
             FROM modules WHERE project_id = ?1 ORDER BY sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([project_id], Self::row_to_module)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_module(&self, m: &Module) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE modules SET name=?1, description=?2, status=?3, start_date=?4, target_date=?5, sort_order=?6, updated_at=?7 WHERE id=?8",
            params![m.name, m.description, m.status.as_str(), m.start_date, m.target_date, m.sort_order, m.updated_at, m.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_module(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM modules WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn add_issue_to_module(&self, module_id: &str, issue_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT OR IGNORE INTO module_issues (module_id, issue_id) VALUES (?1, ?2)",
            params![module_id, issue_id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn remove_issue_from_module(&self, module_id: &str, issue_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "DELETE FROM module_issues WHERE module_id = ?1 AND issue_id = ?2",
            params![module_id, issue_id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_module_issues(&self, module_id: &str) -> Result<Vec<Issue>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT i.id, i.project_id, i.state_id, i.parent_id, i.title, i.description_json, i.priority, i.sequence_id, i.start_date, i.due_date, i.completed_at, i.sort_order, i.created_at, i.updated_at
             FROM issues i JOIN module_issues mi ON i.id = mi.issue_id
             WHERE mi.module_id = ?1 ORDER BY i.sort_order ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([module_id], Self::row_to_issue)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn get_module_with_meta(&self, module_id: &str) -> Result<Option<ModuleWithMeta>, String> {
        let conn = self.conn()?;
        let module = conn.query_row(
            "SELECT id, project_id, name, description, status, start_date, target_date, sort_order, created_at, updated_at
             FROM modules WHERE id = ?1",
            [module_id], Self::row_to_module,
        ).optional().map_err(|e| e.to_string())?;

        match module {
            None => Ok(None),
            Some(m) => {
                let total: i32 = conn.query_row(
                    "SELECT COUNT(*) FROM module_issues WHERE module_id = ?1",
                    [module_id], |row| row.get(0),
                ).map_err(|e| e.to_string())?;
                let completed: i32 = conn.query_row(
                    "SELECT COUNT(*) FROM module_issues mi
                     JOIN issues i ON mi.issue_id = i.id
                     JOIN states s ON i.state_id = s.id
                     WHERE mi.module_id = ?1 AND s.state_group = 'completed'",
                    [module_id], |row| row.get(0),
                ).map_err(|e| e.to_string())?;
                Ok(Some(ModuleWithMeta { module: m, total_issues: total, completed_issues: completed }))
            }
        }
    }

    fn row_to_module(row: &Row) -> Result<Module, rusqlite::Error> {
        Ok(Module {
            id: row.get(0)?, project_id: row.get(1)?, name: row.get(2)?,
            description: row.get(3)?, status: ModuleStatus::from_str(&row.get::<_, String>(4)?),
            start_date: row.get(5)?, target_date: row.get(6)?,
            sort_order: row.get(7)?, created_at: row.get(8)?, updated_at: row.get(9)?,
        })
    }

    // ============================================
    // PAGE CRUD
    // ============================================

    pub fn insert_page(&self, p: &Page) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO pages (id, project_id, parent_id, title, content_json, icon, is_favorite, sort_order, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![p.id, p.project_id, p.parent_id, p.title, p.content_json, p.icon, p.is_favorite as i32, p.sort_order, p.created_at, p.updated_at],
        ).map_err(|e| format!("Failed to insert page: {}", e))?;
        Ok(())
    }

    pub fn get_page(&self, id: &str) -> Result<Option<Page>, String> {
        let conn = self.conn()?;
        conn.query_row(
            "SELECT id, project_id, parent_id, title, content_json, icon, is_favorite, sort_order, created_at, updated_at
             FROM pages WHERE id = ?1",
            [id], Self::row_to_page,
        ).optional().map_err(|e| e.to_string())
    }

    pub fn get_project_pages(&self, project_id: &str, parent_id: Option<&str>) -> Result<Vec<Page>, String> {
        let conn = self.conn()?;
        let mut stmt = if parent_id.is_some() {
            conn.prepare(
                "SELECT id, project_id, parent_id, title, content_json, icon, is_favorite, sort_order, created_at, updated_at
                 FROM pages WHERE project_id = ?1 AND parent_id = ?2 ORDER BY sort_order ASC"
            ).map_err(|e| e.to_string())?
        } else {
            conn.prepare(
                "SELECT id, project_id, parent_id, title, content_json, icon, is_favorite, sort_order, created_at, updated_at
                 FROM pages WHERE project_id = ?1 AND parent_id IS NULL ORDER BY sort_order ASC"
            ).map_err(|e| e.to_string())?
        };

        let rows = if let Some(pid) = parent_id {
            stmt.query_map(params![project_id, pid], Self::row_to_page)
                .map_err(|e| e.to_string())?
        } else {
            stmt.query_map([project_id], Self::row_to_page)
                .map_err(|e| e.to_string())?
        };

        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_page(&self, p: &Page) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE pages SET parent_id=?1, title=?2, content_json=?3, icon=?4, is_favorite=?5, sort_order=?6, updated_at=?7 WHERE id=?8",
            params![p.parent_id, p.title, p.content_json, p.icon, p.is_favorite as i32, p.sort_order, p.updated_at, p.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_page(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM pages WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn search_pages(&self, project_id: &str, query: &str) -> Result<Vec<Page>, String> {
        let conn = self.conn()?;
        let pattern = format!("%{}%", query);
        let mut stmt = conn.prepare(
            "SELECT id, project_id, parent_id, title, content_json, icon, is_favorite, sort_order, created_at, updated_at
             FROM pages WHERE project_id = ?1 AND title LIKE ?2 ORDER BY updated_at DESC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map(params![project_id, pattern], Self::row_to_page)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn create_page_link(&self, source_id: &str, target_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        let now = chrono::Utc::now().timestamp_millis();
        conn.execute(
            "INSERT OR IGNORE INTO page_links (source_page_id, target_page_id, created_at) VALUES (?1, ?2, ?3)",
            params![source_id, target_id, now],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_page_backlinks(&self, page_id: &str) -> Result<Vec<Page>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT p.id, p.project_id, p.parent_id, p.title, p.content_json, p.icon, p.is_favorite, p.sort_order, p.created_at, p.updated_at
             FROM pages p JOIN page_links pl ON p.id = pl.source_page_id
             WHERE pl.target_page_id = ?1 ORDER BY p.title ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([page_id], Self::row_to_page)
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn delete_page_links_from(&self, source_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM page_links WHERE source_page_id = ?1", [source_id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    fn row_to_page(row: &Row) -> Result<Page, rusqlite::Error> {
        Ok(Page {
            id: row.get(0)?, project_id: row.get(1)?, parent_id: row.get(2)?,
            title: row.get(3)?, content_json: row.get(4)?, icon: row.get(5)?,
            is_favorite: row.get::<_, i32>(6)? != 0, sort_order: row.get(7)?,
            created_at: row.get(8)?, updated_at: row.get(9)?,
        })
    }

    // ============================================
    // VIEW CRUD
    // ============================================

    pub fn insert_view(&self, v: &View) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "INSERT INTO views (id, project_id, name, view_type, filters_json, sort_json, group_by, is_default, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![v.id, v.project_id, v.name, v.view_type.as_str(), v.filters_json, v.sort_json, v.group_by, v.is_default as i32, v.created_at, v.updated_at],
        ).map_err(|e| format!("Failed to insert view: {}", e))?;
        Ok(())
    }

    pub fn get_project_views(&self, project_id: &str) -> Result<Vec<View>, String> {
        let conn = self.conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, project_id, name, view_type, filters_json, sort_json, group_by, is_default, created_at, updated_at
             FROM views WHERE project_id = ?1 ORDER BY created_at ASC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([project_id], |row| Ok(View {
            id: row.get(0)?, project_id: row.get(1)?, name: row.get(2)?,
            view_type: ViewType::from_str(&row.get::<_, String>(3)?),
            filters_json: row.get(4)?, sort_json: row.get(5)?,
            group_by: row.get(6)?, is_default: row.get::<_, i32>(7)? != 0,
            created_at: row.get(8)?, updated_at: row.get(9)?,
        })).map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn update_view(&self, v: &View) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE views SET name=?1, view_type=?2, filters_json=?3, sort_json=?4, group_by=?5, is_default=?6, updated_at=?7 WHERE id=?8",
            params![v.name, v.view_type.as_str(), v.filters_json, v.sort_json, v.group_by, v.is_default as i32, v.updated_at, v.id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_view(&self, id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM views WHERE id = ?1", [id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}
