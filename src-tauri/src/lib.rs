pub mod audit;
pub mod backup;
pub mod commands;
pub mod db;
pub mod ids;
pub mod models;
pub mod uuid;
pub mod watcher;

use commands::dashboard::get_user_name;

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
            // User info
            get_user_name,

            // Backup commands
            commands::backup::create_backup,
            commands::backup::restore_backup,
            commands::backup::list_backups,
            commands::backup::delete_backup,

            // Dashboard commands
            commands::dashboard::get_quick_links,
            commands::dashboard::create_quick_link,
            commands::dashboard::update_quick_link,
            commands::dashboard::delete_quick_link,
            commands::dashboard::reorder_quick_links,

            // Plane.so commands - Core Architecture
            // Workspaces
            commands::workspaces::get_workspaces,
            commands::workspaces::create_workspace,
            
            // Projects
            commands::plane::create_project,
            commands::plane::get_projects,
            
            // States
            commands::plane::get_states,
            
            // Issues
            commands::plane::create_issue,
            commands::plane::get_issues,
            commands::plane::get_issues_by_state,
            commands::plane::update_issue,
            commands::plane::update_issue_state,
            commands::plane::delete_issue,
            
            // Activities
            commands::plane::get_activities,
            
            // Modules
            commands::plane::get_modules,
            commands::plane::create_module,
            commands::plane::update_module,
            commands::plane::delete_module,
            commands::plane::get_module_stats,
            commands::plane::get_module_issues,
            commands::plane::recalculate_module_status,

            // Cycles
            commands::plane::get_cycles,
            commands::plane::create_cycle,
            commands::plane::update_cycle,
            commands::plane::delete_cycle,

            // Epics
            commands::plane::get_epics,
            commands::plane::create_epic,
            commands::plane::update_epic,
            commands::plane::delete_epic,
            commands::plane::get_issues_by_epic,
            commands::plane::move_issue_to_epic,

            // Hierarchy (Sub-Work Items)
            commands::plane::create_sub_issue,
            commands::plane::get_sub_issues,

            // Issue Relations
            commands::plane::create_issue_relation,
            commands::plane::delete_issue_relation,
            commands::plane::get_issue_relations,

            // Views
            commands::plane::get_views,
            commands::plane::create_view,
            commands::plane::update_view,
            commands::plane::delete_view,

            // Pages
            commands::plane::get_pages,
            commands::plane::get_page_children,
            commands::plane::create_page,
            commands::plane::update_page,
            commands::plane::delete_page,

            // Cycle Advanced
            commands::plane::get_active_cycle,
            commands::plane::get_cycle_stats,
            commands::plane::update_cycles_status,
            commands::plane::move_pending_to_next_cycle,

            // Module Advanced
            commands::plane::get_module_progress,
            commands::plane::auto_update_module_status,

            // Watcher commands
            watcher::start_watching,
            watcher::stop_watching,
        ])
        .setup(|app| {
            // Inicializar banco de dados
            let app_handle = app.handle().clone();
            let app_data_dir = app_handle.path().app_data_dir()
                .expect("Failed to get app data directory");
            
            let db_path = app_data_dir.join("notionmd_plane.db");
            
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