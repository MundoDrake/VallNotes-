use tauri::State;
use crate::AppState;
use crate::models::{QuickLink, CreateQuickLinkDto, UpdateQuickLinkDto};
use crate::uuid::generate_id;

/// Get the current user's name
#[tauri::command]
pub fn get_user_name() -> String {
    whoami::realname()
}

/// Get all quick links ordered by order_index
#[tauri::command]
pub async fn get_quick_links(state: State<'_, AppState>) -> Result<Vec<QuickLink>, String> {
    let db = state.db.lock().await;
    db.get_quick_links()
}

/// Create a new quick link
#[tauri::command]
pub async fn create_quick_link(
    dto: CreateQuickLinkDto,
    state: State<'_, AppState>
) -> Result<QuickLink, String> {
    let quick_link = QuickLink {
        id: generate_id(),
        title: dto.title,
        url: dto.url,
        icon: dto.icon,
        color: dto.color,
        order_index: 0, // Will be updated to max + 1
        created_at: chrono::Utc::now().timestamp_millis(),
        updated_at: chrono::Utc::now().timestamp_millis(),
    };
    
    let db = state.db.lock().await;
    db.create_quick_link(&quick_link)?;
    
    Ok(quick_link)
}

/// Update an existing quick link
#[tauri::command]
pub async fn update_quick_link(
    id: String,
    updates: UpdateQuickLinkDto,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_quick_link(&id, &updates)
}

/// Delete a quick link
#[tauri::command]
pub async fn delete_quick_link(
    id: String,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_quick_link(&id)
}

/// Update order of multiple quick links
#[tauri::command]
pub async fn reorder_quick_links(
    orders: Vec<(String, i64)>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let mut db = state.db.lock().await;
    db.update_quick_links_order(&orders)
}