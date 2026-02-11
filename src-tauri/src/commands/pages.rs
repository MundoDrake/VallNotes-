use tauri::State;
use crate::AppState;
use crate::models::Page;

#[tauri::command]
pub async fn create_page(
    state: State<'_, AppState>,
    project_id: String,
    title: String,
    parent_id: Option<String>,
    content_json: Option<String>,
    icon: Option<String>,
    sort_order: Option<i32>,
) -> Result<Page, String> {
    if title.trim().is_empty() {
        return Err("Page title cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let page = Page {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        parent_id,
        title,
        content_json,
        icon,
        is_favorite: false,
        sort_order: sort_order.unwrap_or(0),
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_page(&page)?;
    Ok(page)
}

#[tauri::command]
pub async fn get_page(
    state: State<'_, AppState>,
    page_id: String,
) -> Result<Option<Page>, String> {
    let db = state.db.lock().await;
    db.get_page(&page_id)
}

#[tauri::command]
pub async fn get_project_pages(
    state: State<'_, AppState>,
    project_id: String,
    parent_id: Option<String>,
) -> Result<Vec<Page>, String> {
    let db = state.db.lock().await;
    db.get_project_pages(&project_id, parent_id.as_deref())
}

#[tauri::command]
pub async fn update_page(
    state: State<'_, AppState>,
    page_id: String,
    title: String,
    parent_id: Option<String>,
    content_json: Option<String>,
    icon: Option<String>,
    is_favorite: bool,
    sort_order: i32,
) -> Result<Page, String> {
    if title.trim().is_empty() {
        return Err("Page title cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing = db.get_page(&page_id)?
        .ok_or_else(|| format!("Page '{}' not found", page_id))?;

    let now = chrono::Utc::now().timestamp_millis();
    let page = Page {
        id: existing.id,
        project_id: existing.project_id,
        parent_id,
        title,
        content_json,
        icon,
        is_favorite,
        sort_order,
        created_at: existing.created_at,
        updated_at: now,
    };

    db.update_page(&page)?;
    Ok(page)
}

#[tauri::command]
pub async fn delete_page(
    state: State<'_, AppState>,
    page_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_page(&page_id)
}

#[tauri::command]
pub async fn search_pages(
    state: State<'_, AppState>,
    project_id: String,
    query: String,
) -> Result<Vec<Page>, String> {
    let db = state.db.lock().await;
    db.search_pages(&project_id, &query)
}

#[tauri::command]
pub async fn create_page_link(
    state: State<'_, AppState>,
    source_page_id: String,
    target_page_id: String,
) -> Result<(), String> {
    if source_page_id == target_page_id {
        return Err("A page cannot link to itself".to_string());
    }

    let db = state.db.lock().await;
    db.create_page_link(&source_page_id, &target_page_id)
}

#[tauri::command]
pub async fn get_page_backlinks(
    state: State<'_, AppState>,
    page_id: String,
) -> Result<Vec<Page>, String> {
    let db = state.db.lock().await;
    db.get_page_backlinks(&page_id)
}

#[tauri::command]
pub async fn delete_page_links_from(
    state: State<'_, AppState>,
    source_page_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_page_links_from(&source_page_id)
}
