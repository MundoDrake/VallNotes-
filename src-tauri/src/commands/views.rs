use tauri::State;
use crate::AppState;
use crate::models::{View, ViewType};

#[tauri::command]
pub async fn create_view(
    state: State<'_, AppState>,
    project_id: String,
    name: String,
    view_type: String,
    filters_json: Option<String>,
    sort_json: Option<String>,
    group_by: Option<String>,
    is_default: Option<bool>,
) -> Result<View, String> {
    if name.trim().is_empty() {
        return Err("View name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let view = View {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        name,
        view_type: ViewType::from_str(&view_type),
        filters_json: filters_json.unwrap_or_else(|| "{}".to_string()),
        sort_json: sort_json.unwrap_or_else(|| "[]".to_string()),
        group_by,
        is_default: is_default.unwrap_or(false),
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_view(&view)?;
    Ok(view)
}

#[tauri::command]
pub async fn get_project_views(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<View>, String> {
    let db = state.db.lock().await;
    db.get_project_views(&project_id)
}

#[tauri::command]
pub async fn update_view(
    state: State<'_, AppState>,
    view_id: String,
    name: String,
    view_type: String,
    filters_json: String,
    sort_json: String,
    group_by: Option<String>,
    is_default: bool,
) -> Result<View, String> {
    if name.trim().is_empty() {
        return Err("View name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let view = View {
        id: view_id,
        project_id: String::new(), // Not used by update_view SQL
        name,
        view_type: ViewType::from_str(&view_type),
        filters_json,
        sort_json,
        group_by,
        is_default,
        created_at: 0, // Not used by update_view SQL
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.update_view(&view)?;
    Ok(view)
}

#[tauri::command]
pub async fn delete_view(
    state: State<'_, AppState>,
    view_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_view(&view_id)
}
