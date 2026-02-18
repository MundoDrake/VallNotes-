use serde::{Deserialize, Serialize};

// ============================================
// PLANE.SO MODELS - Core Architecture
// ============================================

// ============================================
// Enums
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Priority {
    None,
    Low,
    Medium,
    High,
    Urgent,
}

impl Priority {
    pub fn as_str(&self) -> &'static str {
        match self {
            Priority::None => "none",
            Priority::Low => "low",
            Priority::Medium => "medium",
            Priority::High => "high",
            Priority::Urgent => "urgent",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum StateGroup {
    Backlog,
    Unstarted,
    Started,
    Completed,
    Canceled,
}

impl StateGroup {
    pub fn as_str(&self) -> &'static str {
        match self {
            StateGroup::Backlog => "backlog",
            StateGroup::Unstarted => "unstarted",
            StateGroup::Started => "started",
            StateGroup::Completed => "completed",
            StateGroup::Canceled => "canceled",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum CycleStatus {
    Upcoming,
    Active,
    Completed,
}

impl CycleStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            CycleStatus::Upcoming => "upcoming",
            CycleStatus::Active => "active",
            CycleStatus::Completed => "completed",
        }
    }
}

// ============================================
// Core Models - Plane.so Architecture
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Workspace {
    pub id: String,
    pub name: String,
    pub slug: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub workspace_id: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub identifier: String,
    pub icon: Option<String>,
    pub color: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct State {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub color: String,
    pub order_index: i64,
    pub state_group: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Module {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub order_index: i64,
    pub color: Option<String>,
    pub status: String,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub lead: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleStats {
    pub module_id: String,
    pub total_issues: i64,
    pub completed_issues: i64,
    pub completion_percentage: f64,
    pub by_status: std::collections::HashMap<String, i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cycle {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub status: String,
    pub created_at: i64,
    pub updated_at: i64,
}

/// Estatísticas de um Cycle (Sprint) - Burn down
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CycleStats {
    pub cycle_id: String,
    pub total_issues: i64,
    pub completed_issues: i64,
    pub in_progress_issues: i64,
    pub completion_percentage: f64,
    pub days_remaining: Option<i32>,
}

/// Progresso detalhado de um Módulo
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleProgress {
    pub module_id: String,
    pub name: String,
    pub current_status: String,
    pub suggested_status: String,
    pub total_issues: i64,
    pub completed_issues: i64,
    pub completion_percentage: f64,
    pub total_estimate: i64,
    pub completed_estimate: i64,
    pub estimate_completion_percentage: f64,
    pub by_status: std::collections::HashMap<String, i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Issue {
    pub id: String,
    pub project_id: String,
    pub state_id: String,
    pub module_id: Option<String>,
    pub cycle_id: Option<String>,
    pub epic_id: Option<String>,   // Novo: vínculo com Epic
    pub parent_id: Option<String>, // Novo: para hierarquia Sub-WI
    pub sequence_number: i64,
    pub display_name: String,
    pub title: String,
    pub description: Option<String>,
    pub priority: String,
    pub assignee_id: Option<String>,
    pub reporter_id: String,
    pub start_date: Option<i64>,
    pub due_date: Option<i64>,
    pub completed_at: Option<i64>,
    pub estimate: Option<i64>,
    pub created_at: i64,
    pub updated_at: i64,
}

/// Epic - Agrupamento de Work Items
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Epic {
    pub id: String,
    pub project_id: String,
    pub title: String,
    pub description: Option<String>,
    pub state: String, // 'backlog', 'in_progress', 'completed'
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub created_at: i64,
    pub updated_at: i64,
}

/// Relacionamento entre Work Items
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IssueRelation {
    pub id: String,
    pub source_id: String,     // WI que tem a relação
    pub target_id: String,     // WI relacionado
    pub relation_type: String, // 'blocks', 'blocked_by', 'relates_to', 'duplicate_of', 'parent', 'child'
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Label {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub color: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Activity {
    pub id: String,
    pub issue_id: String,
    pub actor_id: String,
    pub field: String,
    pub old_value: Option<String>,
    pub new_value: Option<String>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Comment {
    pub id: String,
    pub issue_id: String,
    pub author_id: String,
    pub content: String,
    pub parent_id: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

// ============================================
// DTOs for Create/Update operations
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateWorkspaceDto {
    pub name: String,
    pub slug: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateProjectDto {
    pub workspace_id: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub identifier: String,
    pub icon: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateIssueDto {
    pub project_id: String,
    pub title: String,
    pub description: Option<String>,
    pub state_id: Option<String>, // Added state_id
    pub priority: Option<String>,
    pub assignee_id: Option<String>,
    pub module_id: Option<String>,
    pub cycle_id: Option<String>,
    pub epic_id: Option<String>,   // Novo: vínculo opcional com Epic
    pub parent_id: Option<String>, // Novo: para criar Sub-Work Item
    pub due_date: Option<i64>,
    pub estimate: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateIssueDto {
    pub title: Option<String>,
    pub description: Option<String>,
    pub state_id: Option<String>,
    pub priority: Option<String>,
    pub assignee_id: Option<String>,
    pub module_id: Option<String>,
    pub cycle_id: Option<String>,
    pub due_date: Option<i64>,
    pub estimate: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateIssueStateDto {
    pub state_id: String,
    pub actor_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateModuleDto {
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub color: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub lead: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateModuleDto {
    pub name: Option<String>,
    pub description: Option<String>,
    pub order_index: Option<i64>,
    pub color: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub lead: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateCycleDto {
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateCycleDto {
    pub name: Option<String>,
    pub description: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
    pub status: Option<String>,
}

// ============================================
// Epic & Hierarchy DTOs
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateEpicDto {
    pub project_id: String,
    pub title: String,
    pub description: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateEpicDto {
    pub title: Option<String>,
    pub description: Option<String>,
    pub state: Option<String>,
    pub start_date: Option<i64>,
    pub end_date: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateIssueRelationDto {
    pub source_id: String,
    pub target_id: String,
    pub relation_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MoveToEpicDto {
    pub issue_id: String,
    pub epic_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateSubIssueDto {
    pub parent_id: String, // ID do Work Item pai
    pub title: String,
    pub description: Option<String>,
    pub priority: Option<String>,
    pub assignee_id: Option<String>,
}

// ============================================
// View Models (Visualizações/Filtros)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct View {
    pub id: String, // VW-1, VW-2...
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub view_type: String, // "project" | "personal"
    pub layout: String,    // "list" | "kanban" | "calendar" | "gantt" | "spreadsheet"
    pub filters: String,   // JSON com filtros
    pub group_by: Option<String>,
    pub sub_group_by: Option<String>,
    pub sort_by: Option<String>,
    pub sort_direction: String, // "asc" | "desc"
    pub is_favorite: bool,
    pub created_by: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateViewDto {
    pub project_id: String,
    pub name: String,
    pub description: Option<String>,
    pub view_type: String,
    pub layout: String,
    pub filters: Option<String>,
    pub group_by: Option<String>,
    pub sub_group_by: Option<String>,
    pub sort_by: Option<String>,
    pub sort_direction: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateViewDto {
    pub name: Option<String>,
    pub description: Option<String>,
    pub layout: Option<String>,
    pub filters: Option<String>,
    pub group_by: Option<String>,
    pub sub_group_by: Option<String>,
    pub sort_by: Option<String>,
    pub sort_direction: Option<String>,
    pub is_favorite: Option<bool>,
}

// ============================================
// Page Models (Documentação)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Page {
    pub id: String, // PG-1, PG-2...
    pub project_id: String,
    pub parent_id: Option<String>, // Para hierarquia de páginas
    pub title: String,
    pub content: String,    // JSON do editor rich text
    pub page_type: String,  // "meeting" | "spec" | "wiki" | "brainstorm"
    pub visibility: String, // "public" | "private"
    pub mentions: String,   // JSON array de WI mencionados
    pub created_by: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatePageDto {
    pub project_id: String,
    pub parent_id: Option<String>,
    pub title: String,
    pub content: Option<String>,
    pub page_type: String,
    pub visibility: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdatePageDto {
    pub title: Option<String>,
    pub content: Option<String>,
    pub page_type: Option<String>,
    pub visibility: Option<String>,
    pub mentions: Option<String>,
}

// ============================================
// Dashboard Models - Quick Links
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuickLink {
    pub id: String,
    pub title: String,
    pub url: String,
    pub icon: Option<String>,
    pub color: Option<String>,
    pub order_index: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateQuickLinkDto {
    pub title: String,
    pub url: String,
    pub icon: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateQuickLinkDto {
    pub title: Option<String>,
    pub url: Option<String>,
    pub icon: Option<String>,
    pub color: Option<String>,
    pub order_index: Option<i64>,
}
