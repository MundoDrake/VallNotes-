use tauri::State;
use crate::AppState;
use crate::models::{Module, ModuleStatus, ModuleWithMeta, Issue};

#[tauri::command]
pub async fn create_module(
    state: State<'_, AppState>,
    project_id: String,
    name: String,
    description: Option<String>,
    status: Option<String>,
    start_date: Option<i64>,
    target_date: Option<i64>,
    sort_order: Option<i32>,
) -> Result<Module, String> {
    if name.trim().is_empty() {
        return Err("Module name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let module = Module {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        name,
        description,
        status: ModuleStatus::from_str(&status.unwrap_or_else(|| "backlog".to_string())),
        start_date,
        target_date,
        sort_order: sort_order.unwrap_or(0),
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_module(&module)?;
    Ok(module)
}

#[tauri::command]
pub async fn get_project_modules(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<Module>, String> {
    let db = state.db.lock().await;
    db.get_project_modules(&project_id)
}

#[tauri::command]
pub async fn get_module_with_meta(
    state: State<'_, AppState>,
    module_id: String,
) -> Result<Option<ModuleWithMeta>, String> {
    let db = state.db.lock().await;
    db.get_module_with_meta(&module_id)
}

#[tauri::command]
pub async fn update_module(
    state: State<'_, AppState>,
    module_id: String,
    name: String,
    description: Option<String>,
    status: String,
    start_date: Option<i64>,
    target_date: Option<i64>,
    sort_order: i32,
) -> Result<Module, String> {
    if name.trim().is_empty() {
        return Err("Module name cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing = db.get_module_with_meta(&module_id)?
        .ok_or_else(|| format!("Module '{}' not found", module_id))?;

    let now = chrono::Utc::now().timestamp_millis();
    let module = Module {
        id: existing.module.id,
        project_id: existing.module.project_id,
        name,
        description,
        status: ModuleStatus::from_str(&status),
        start_date,
        target_date,
        sort_order,
        created_at: existing.module.created_at,
        updated_at: now,
    };

    db.update_module(&module)?;
    Ok(module)
}

#[tauri::command]
pub async fn delete_module(
    state: State<'_, AppState>,
    module_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_module(&module_id)
}

#[tauri::command]
pub async fn add_issue_to_module(
    state: State<'_, AppState>,
    module_id: String,
    issue_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.add_issue_to_module(&module_id, &issue_id)
}

#[tauri::command]
pub async fn remove_issue_from_module(
    state: State<'_, AppState>,
    module_id: String,
    issue_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.remove_issue_from_module(&module_id, &issue_id)
}

#[tauri::command]
pub async fn get_module_issues(
    state: State<'_, AppState>,
    module_id: String,
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_module_issues(&module_id)
}
