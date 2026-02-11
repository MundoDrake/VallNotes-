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
            commands::items::get_item,
            commands::items::get_items_by_parent,
            commands::items::get_workspace_items,
            commands::items::create_item,
            commands::items::update_item,
            commands::items::update_item_property,
            commands::items::move_item,
            commands::items::delete_item,
            commands::items::search_items,
            
            // Migration commands
            commands::migrate::scan_and_index_workspace,
            commands::migrate::get_migration_status,
            commands::migrate::rebuild_database_from_files,
            
            // Relation commands
            commands::relations::get_backlinks,
            commands::relations::create_relation,
            commands::relations::delete_relation,
            
            // Watcher commands
            watcher::start_watching,
            watcher::stop_watching,
        ])
        .setup(|app| {
            // Inicializar banco de dados
            let app_handle = app.handle().clone();
            let app_data_dir = app_handle.path().app_data_dir()
                .expect("Failed to get app data directory");
            
            let db_path = app_data_dir.join("notionmd_v2.db");
            
            tauri::async_runtime::block_on(async move {
                let state = app_handle.state::<AppState>();
                let mut db_guard = state.db.lock().await;
                let db_ref: &mut db::Database = &mut *db_guard;
                if let Err(e) = db_ref.initialize(&db_path).await {
                    eprintln!("Failed to initialize database: {}", e);
                }
            });
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
