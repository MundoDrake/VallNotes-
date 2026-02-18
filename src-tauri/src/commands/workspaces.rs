use tauri::State;
use crate::AppState;
use crate::models::*;
use crate::uuid::generate_id;

#[tauri::command]
pub async fn get_workspaces(
    state: State<'_, AppState>
) -> Result<Vec<Workspace>, String> {
    let db = state.db.lock().await;
    db.get_workspaces()
}

#[tauri::command]
pub async fn create_workspace(
    dto: CreateWorkspaceDto,
    state: State<'_, AppState>
) -> Result<Workspace, String> {
    let workspace = Workspace {
        id: generate_id(),
        name: dto.name,
        slug: dto.slug,
        created_at: chrono::Utc::now().timestamp_millis(),
        updated_at: chrono::Utc::now().timestamp_millis(),
    };
    
    let db = state.db.lock().await;
    db.create_workspace(&workspace)?;
    
    Ok(workspace)
}