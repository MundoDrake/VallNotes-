use crate::AppState;
use tauri::{AppHandle, State};

/// Legacy scan command - no longer used in Plane.so architecture
/// All data is now stored in SQLite database
#[tauri::command]
pub async fn scan_workspace(
    _app: AppHandle,
    _state: State<'_, AppState>,
    _workspace_id: String,
) -> Result<(), String> {
    println!("[Scan] Scan command is deprecated - using database-only architecture");
    Ok(())
}