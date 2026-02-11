use tauri::State;
use crate::AppState;
use crate::models::*;

#[tauri::command]
pub async fn get_backlinks(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<Vec<Relation>, String> {
    let db = state.db.lock().await;
    db.get_backlinks(&item_id)
}

#[tauri::command]
pub async fn create_relation(
    state: State<'_, AppState>,
    source_id: String,
    target_id: String,
    relation_type: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.create_relation(&source_id, &target_id, &relation_type)
}

#[tauri::command]
pub async fn delete_relation(
    state: State<'_, AppState>,
    source_id: String,
    target_id: String,
    relation_type: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    
    // TODO: Implementar delete no db.rs
    // Por enquanto retorna Ok
    Ok(())
}
