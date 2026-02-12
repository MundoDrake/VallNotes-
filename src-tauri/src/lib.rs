pub mod backup;
pub mod commands;
pub mod db;
pub mod models;
pub mod uuid;
pub mod watcher;

use tauri::Manager;
use std::sync::Arc;
use tokio::sync::Mutex;

pub struct AppState {
    pub db: Arc<Mutex<db::Database>>,
    pub watchers: Arc<Mutex<watcher::WorkspaceWatchers>>,
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            db: Arc::new(Mutex::new(db::Database::new())),
            watchers: Arc::new(Mutex::new(watcher::WorkspaceWatchers::new())),
        })
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            // Backup commands
            commands::backup::create_backup,
            commands::backup::restore_backup,
            commands::backup::list_backups,
            commands::backup::delete_backup,
            
            // Item commands
            commands::items::create_item,
            commands::items::get_item,
            commands::items::get_item_with_content,
            commands::items::get_items,
            commands::items::get_items_by_parent,
            commands::items::get_workspace_items,
            commands::items::update_item,
            commands::items::update_item_properties,
            commands::items::delete_item,
            commands::items::batch_delete_items,
            commands::items::move_item,
            
            // Content commands
            commands::items::save_content,
            commands::items::load_content,
            
            // Search commands
            commands::items::search_items,
            
            // Migration commands
            commands::items::migrate_from_filesystem,
            commands::items::get_migration_status,
            
            // Export commands
            commands::items::export_workspace,
            
            // Relation commands
            commands::relations::get_backlinks,
            commands::relations::create_relation,
            commands::relations::delete_relation,
            
            // Workspace commands
            commands::workspaces::get_workspaces,
            commands::workspaces::create_workspace,
            commands::workspaces::rename_workspace,
            commands::workspaces::delete_workspace,
            commands::workspaces::update_workspace_order,
            
            // Watcher commands
            watcher::start_watching,
            watcher::stop_watching,
            
            // Scan commands
            commands::scan::scan_workspace,
        ])
        .setup(|app| {
            // Inicializar banco de dados
            let app_handle = app.handle().clone();
            let app_data_dir = app_handle.path().app_data_dir()
                .expect("Failed to get app data directory");
            
            let db_path = app_data_dir.join("notionmd_v3.db");
            
            if let Err(e) = std::fs::create_dir_all(&app_data_dir) {
                eprintln!("Failed to create app data directory: {}", e);
            }
            
            let state = app_handle.state::<AppState>();
            let mut db_guard = state.db.blocking_lock();
            if let Err(e) = db_guard.initialize(&db_path) {
                eprintln!("Failed to initialize database: {}", e);
            }
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
