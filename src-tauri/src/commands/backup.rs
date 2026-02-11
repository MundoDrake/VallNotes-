use tauri::Manager;
use crate::backup::{BackupManager, BackupManifest};
use std::path::Path;

#[tauri::command]
pub async fn create_backup(
    app_handle: tauri::AppHandle,
    workspace_paths: Vec<String>,
) -> Result<BackupManifest, String> {
    let app_data_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {:?}", e))?;
    
    let db_path = app_data_dir.join("notionmd.db");
    
    let backup_mgr = BackupManager::new(&app_data_dir);
    backup_mgr.create_backup(&db_path, &workspace_paths)
}

#[tauri::command]
pub async fn restore_backup(
    app_handle: tauri::AppHandle,
    timestamp: String,
) -> Result<(), String> {
    let app_data_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {:?}", e))?;
    
    let backup_mgr = BackupManager::new(&app_data_dir);
    backup_mgr.restore_backup(&timestamp)
}

#[tauri::command]
pub async fn list_backups(
    app_handle: tauri::AppHandle,
) -> Result<Vec<BackupManifest>, String> {
    let app_data_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {:?}", e))?;
    
    let backup_mgr = BackupManager::new(&app_data_dir);
    backup_mgr.list_backups()
}

#[tauri::command]
pub async fn delete_backup(
    app_handle: tauri::AppHandle,
    timestamp: String,
) -> Result<(), String> {
    let app_data_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {:?}", e))?;
    
    let backup_mgr = BackupManager::new(&app_data_dir);
    backup_mgr.delete_backup(&timestamp)
}
