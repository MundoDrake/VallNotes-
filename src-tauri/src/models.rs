use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ItemType {
    Folder,
    File,
    Database,
}

impl ItemType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ItemType::Folder => "folder",
            ItemType::File => "file",
            ItemType::Database => "database",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Item {
    pub id: String,
    pub workspace_id: String,
    pub path: String,
    #[serde(rename = "type")]
    pub item_type: ItemType,
    pub title: Option<String>,
    pub properties: serde_json::Value,
    pub content_hash: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    pub parent_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemContent {
    pub id: String,
    pub title: String,
    pub blocks: Vec<serde_json::Value>,
    pub properties: Vec<PropertyValue>,
    pub created_at: String,
    pub updated_at: String,
    pub version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PropertyValue {
    pub property_id: String,
    pub value: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Relation {
    pub source_id: String,
    pub target_id: String,
    pub relation_type: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Workspace {
    pub id: String,
    pub name: String,
    pub path: String,
    pub order_index: i32,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MigrationResult {
    pub total_files: usize,
    pub migrated: usize,
    pub already_had_id: usize,
    pub failed: usize,
    pub duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MigrationStatus {
    pub workspace_id: String,
    pub migrated_at: i64,
    pub total_files: i32,
    pub status: String,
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
