use tauri::State;
use crate::AppState;
use crate::models::Workspace;

#[tauri::command]
pub async fn get_workspaces(
    state: State<'_, AppState>,
) -> Result<Vec<Workspace>, String> {
    let db = state.db.lock().await;
    db.get_workspaces()
}

#[tauri::command]
pub async fn create_workspace(
    state: State<'_, AppState>,
    workspace: Workspace,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.create_workspace(&workspace)
}

#[tauri::command]
pub async fn rename_workspace(
    state: State<'_, AppState>,
    id: String,
    new_name: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.rename_workspace(&id, &new_name)
}

#[tauri::command]
pub async fn delete_workspace(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_workspace(&id)
}

#[tauri::command]
pub async fn update_workspace_order(
    state: State<'_, AppState>,
    id: String,
    order: i64,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_workspace_order(&id, order)
}
