use serde::{Deserialize, Serialize};


// ============================================
// Enums
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ItemType {
    Folder,
    File,
    Database,
    Task,
}

impl ItemType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ItemType::Folder => "folder",
            ItemType::File => "file",
            ItemType::Database => "database",
            ItemType::Task => "task",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ItemStatus {
    Backlog,
    Todo,
    InProgress,
    Review,
    Done,
    Canceled,
    Archived,
}

impl ItemStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            ItemStatus::Backlog => "backlog",
            ItemStatus::Todo => "todo",
            ItemStatus::InProgress => "in_progress",
            ItemStatus::Review => "review",
            ItemStatus::Done => "done",
            ItemStatus::Canceled => "canceled",
            ItemStatus::Archived => "archived",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum RelationType {
    Mention,
    Blocks,
    BlockedBy,
    RelatesTo,
    Parent,
    Child,
}

impl RelationType {
    pub fn as_str(&self) -> &'static str {
        match self {
            RelationType::Mention => "mention",
            RelationType::Blocks => "blocks",
            RelationType::BlockedBy => "blocked_by",
            RelationType::RelatesTo => "relates_to",
            RelationType::Parent => "parent",
            RelationType::Child => "child",
        }
    }
}

// ============================================
// Core Models
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Item {
    pub id: String,
    pub workspace_id: String,
    pub parent_id: Option<String>,
    #[serde(rename = "type")]
    pub item_type: ItemType,
    pub title: Option<String>,
    pub status: Option<String>,
    pub priority: Option<i32>,
    pub due_date: Option<i64>,
    pub properties: serde_json::Value,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemContent {
    pub item_id: String,
    pub content: serde_json::Value,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Relation {
    pub source_id: String,
    pub target_id: String,
    pub relation_type: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Workspace {
    pub id: String,
    pub name: String,
    pub path: String,
    pub order_index: i64,
    pub created_at: String,
    pub updated_at: String,
}

// ============================================
// DTOs (Data Transfer Objects)
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateItemDto {
    pub workspace_id: String,
    pub parent_id: Option<String>,
    pub title: String,
    pub item_type: ItemType,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub priority: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub due_date: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub properties: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub content: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ItemPropertyUpdate {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub priority: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub due_date: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub properties: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ItemFilters {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub workspace_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_id: Option<String>,
    #[serde(default)]
    pub root_only: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub item_types: Option<Vec<ItemType>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub priority: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub due_before: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub due_after: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sort_by: Option<String>,
    #[serde(default)]
    pub sort_desc: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub limit: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SaveContentDto {
    pub item_id: String,
    pub content: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateRelationDto {
    pub source_id: String,
    pub target_id: String,
    pub relation_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchQueryDto {
    pub workspace_id: String,
    pub query: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub limit: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BatchOperationDto {
    pub item_ids: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updates: Option<ItemPropertyUpdate>,
}

// ============================================
// Migration & Export Models
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MigrationStatus {
    pub workspace_id: String,
    pub migrated_at: i64,
    pub total_items: i32,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MigrationResult {
    pub total_files: usize,
    pub migrated: usize,
    pub failed: usize,
    pub backup_path: String,
    pub duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExportResult {
    pub workspace_id: String,
    pub exported_items: usize,
    pub export_path: String,
    pub duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConflictInfo {
    pub item_id: String,
    pub item_title: String,
    pub db_updated_at: i64,
    pub fs_updated_at: i64,
    pub db_content_hash: String,
    pub fs_content_hash: String,
}

// ============================================
// Response Models
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaginatedItems {
    pub items: Vec<Item>,
    pub total: i64,
    pub page: i64,
    pub per_page: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemWithRelations {
    #[serde(flatten)]
    pub item: Item,
    pub relations: Vec<Relation>,
    pub backlinks: Vec<Relation>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemWithContent {
    #[serde(flatten)]
    pub item: Item,
    pub content: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub items: Vec<Item>,
    pub query: String,
    pub total: i64,
}
