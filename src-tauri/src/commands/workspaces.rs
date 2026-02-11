use tauri::State;
use crate::AppState;
use crate::models::Workspace;

#[tauri::command]
pub async fn create_workspace(
    state: State<'_, AppState>,
    name: String,
    slug: String,
    description: Option<String>,
) -> Result<Workspace, String> {
    if name.trim().is_empty() {
        return Err("Workspace name cannot be empty".to_string());
    }
    if slug.trim().is_empty() {
        return Err("Workspace slug cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let workspace = Workspace {
        id: uuid::Uuid::now_v7().to_string(),
        name,
        slug,
        description,
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_workspace(&workspace)?;
    Ok(workspace)
}

#[tauri::command]
pub async fn get_workspace(
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<Option<Workspace>, String> {
    let db = state.db.lock().await;
    db.get_workspace(&workspace_id)
}

#[tauri::command]
pub async fn get_all_workspaces(
    state: State<'_, AppState>,
) -> Result<Vec<Workspace>, String> {
    let db = state.db.lock().await;
    db.get_all_workspaces()
}

#[tauri::command]
pub async fn update_workspace(
    state: State<'_, AppState>,
    workspace_id: String,
    name: String,
    slug: String,
    description: Option<String>,
) -> Result<Workspace, String> {
    if name.trim().is_empty() {
        return Err("Workspace name cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing = db.get_workspace(&workspace_id)?
        .ok_or_else(|| format!("Workspace '{}' not found", workspace_id))?;

    let now = chrono::Utc::now().timestamp_millis();
    let workspace = Workspace {
        id: existing.id,
        name,
        slug,
        description,
        created_at: existing.created_at,
        updated_at: now,
    };

    db.update_workspace(&workspace)?;
    Ok(workspace)
}

#[tauri::command]
pub async fn delete_workspace(
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_workspace(&workspace_id)
}
