use serde::{Deserialize, Serialize};

// ============================================
// WORKSPACE
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Workspace {
    pub id: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// PROJECT (ClickUp Space / Plane Project)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub workspace_id: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub cover_color: Option<String>,
    pub sequence_counter: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// STATE (per-project workflow - Plane-style)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum StateGroup {
    Backlog,
    Unstarted,
    Started,
    Completed,
    Cancelled,
}

impl StateGroup {
    pub fn as_str(&self) -> &'static str {
        match self {
            StateGroup::Backlog => "backlog",
            StateGroup::Unstarted => "unstarted",
            StateGroup::Started => "started",
            StateGroup::Completed => "completed",
            StateGroup::Cancelled => "cancelled",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "backlog" => StateGroup::Backlog,
            "unstarted" => StateGroup::Unstarted,
            "started" => StateGroup::Started,
            "completed" => StateGroup::Completed,
            "cancelled" => StateGroup::Cancelled,
            _ => StateGroup::Backlog,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct State {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub color: String,
    pub state_group: StateGroup,
    pub sort_order: i32,
    pub is_default: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// LABEL (per-project tags)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Label {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub color: String,
    pub sort_order: i32,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// ISSUE (work item - Plane-style)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Priority {
    Urgent,
    High,
    Medium,
    Low,
    None,
}

impl Priority {
    pub fn as_str(&self) -> &'static str {
        match self {
            Priority::Urgent => "urgent",
            Priority::High => "high",
            Priority::Medium => "medium",
            Priority::Low => "low",
            Priority::None => "none",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "urgent" => Priority::Urgent,
            "high" => Priority::High,
            "medium" => Priority::Medium,
            "low" => Priority::Low,
            _ => Priority::None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Issue {
    pub id: String,
    pub project_id: String,
    pub state_id: Option<String>,
    pub parent_id: Option<String>,
    pub title: String,
    pub description_json: Option<String>,
    pub priority: Priority,
    pub sequence_id: i64,
    pub start_date: Option<i64>,
    pub due_date: Option<i64>,
    pub completed_at: Option<i64>,
    pub sort_order: i32,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IssueWithDetails {
    pub issue: Issue,
    pub state: Option<State>,
    pub labels: Vec<Label>,
    pub sub_issue_count: i32,
    pub project_slug: String,
}

// ============================================
// CYCLE (Sprint - Plane-style)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum CycleStatus {
    Draft,
    Active,
    Completed,
}

impl CycleStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            CycleStatus::Draft => "draft",
            CycleStatus::Active => "active",
            CycleStatus::Completed => "completed",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "draft" => CycleStatus::Draft,
            "active" => CycleStatus::Active,
            "completed" => CycleStatus::Completed,
            _ => CycleStatus::Draft,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cycle {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub status: CycleStatus,
    pub sort_order: i32,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CycleWithMeta {
    pub cycle: Cycle,
    pub total_issues: i32,
    pub completed_issues: i32,
}

// ============================================
// MODULE (Feature grouping - Plane-style)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum ModuleStatus {
    Backlog,
    Planned,
    InProgress,
    Completed,
    Cancelled,
}

impl ModuleStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            ModuleStatus::Backlog => "backlog",
            ModuleStatus::Planned => "planned",
            ModuleStatus::InProgress => "in_progress",
            ModuleStatus::Completed => "completed",
            ModuleStatus::Cancelled => "cancelled",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "backlog" => ModuleStatus::Backlog,
            "planned" => ModuleStatus::Planned,
            "in_progress" => ModuleStatus::InProgress,
            "completed" => ModuleStatus::Completed,
            "cancelled" => ModuleStatus::Cancelled,
            _ => ModuleStatus::Backlog,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Module {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub status: ModuleStatus,
    pub start_date: Option<i64>,
    pub target_date: Option<i64>,
    pub sort_order: i32,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleWithMeta {
    pub module: Module,
    pub total_issues: i32,
    pub completed_issues: i32,
}

// ============================================
// PAGE (Notion-style wiki)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Page {
    pub id: String,
    pub project_id: String,
    pub parent_id: Option<String>,
    pub title: String,
    pub content_json: Option<String>,
    pub icon: Option<String>,
    pub is_favorite: bool,
    pub sort_order: i32,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// VIEW (saved filters - ClickUp-style)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum ViewType {
    List,
    Board,
    Table,
    Calendar,
}

impl ViewType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ViewType::List => "list",
            ViewType::Board => "board",
            ViewType::Table => "table",
            ViewType::Calendar => "calendar",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "list" => ViewType::List,
            "board" => ViewType::Board,
            "table" => ViewType::Table,
            "calendar" => ViewType::Calendar,
            _ => ViewType::List,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct View {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub view_type: ViewType,
    pub filters_json: String,
    pub sort_json: String,
    pub group_by: Option<String>,
    pub is_default: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// PAGE LINKS (wiki backlinks)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageLink {
    pub source_page_id: String,
    pub target_page_id: String,
    pub created_at: i64,
}
