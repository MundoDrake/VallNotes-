use tauri::State;
use crate::AppState;
use crate::models::Label;

#[tauri::command]
pub async fn get_project_labels(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<Label>, String> {
    let db = state.db.lock().await;
    db.get_project_labels(&project_id)
}

#[tauri::command]
pub async fn create_label(
    state: State<'_, AppState>,
    project_id: String,
    name: String,
    color: String,
    sort_order: Option<i32>,
) -> Result<Label, String> {
    if name.trim().is_empty() {
        return Err("Label name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let label = Label {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        name,
        color,
        sort_order: sort_order.unwrap_or(0),
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_label(&label)?;
    Ok(label)
}

#[tauri::command]
pub async fn update_label(
    state: State<'_, AppState>,
    label_id: String,
    name: String,
    color: String,
    sort_order: i32,
) -> Result<Label, String> {
    if name.trim().is_empty() {
        return Err("Label name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let label = Label {
        id: label_id,
        project_id: String::new(), // Not used by update_label SQL
        name,
        color,
        sort_order,
        created_at: 0, // Not used by update_label SQL
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.update_label(&label)?;
    Ok(label)
}

#[tauri::command]
pub async fn delete_label(
    state: State<'_, AppState>,
    label_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_label(&label_id)
}
