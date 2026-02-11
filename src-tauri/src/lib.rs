pub mod commands;
pub mod db;
pub mod models;

use tauri::Manager;
use std::sync::Arc;
use tokio::sync::Mutex;

pub struct AppState {
    pub db: Arc<Mutex<db::Database>>,
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            db: Arc::new(Mutex::new(db::Database::new())),
        })
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            // Workspace commands
            commands::workspaces::create_workspace,
            commands::workspaces::get_workspace,
            commands::workspaces::get_all_workspaces,
            commands::workspaces::update_workspace,
            commands::workspaces::delete_workspace,

            // Project commands
            commands::projects::create_project,
            commands::projects::get_project,
            commands::projects::get_workspace_projects,
            commands::projects::update_project,
            commands::projects::delete_project,

            // State commands
            commands::states::get_project_states,
            commands::states::create_state,
            commands::states::update_state,
            commands::states::delete_state,

            // Label commands
            commands::labels::get_project_labels,
            commands::labels::create_label,
            commands::labels::update_label,
            commands::labels::delete_label,

            // Issue commands
            commands::issues::create_issue,
            commands::issues::get_issue,
            commands::issues::get_issue_details,
            commands::issues::get_project_issues,
            commands::issues::get_issues_by_state,
            commands::issues::get_sub_issues,
            commands::issues::update_issue,
            commands::issues::update_issue_state,
            commands::issues::update_issue_priority,
            commands::issues::delete_issue,
            commands::issues::search_issues,
            commands::issues::add_issue_label,
            commands::issues::remove_issue_label,

            // Cycle commands
            commands::cycles::create_cycle,
            commands::cycles::get_project_cycles,
            commands::cycles::get_cycle_with_meta,
            commands::cycles::update_cycle,
            commands::cycles::delete_cycle,
            commands::cycles::add_issue_to_cycle,
            commands::cycles::remove_issue_from_cycle,
            commands::cycles::get_cycle_issues,

            // Module commands
            commands::modules::create_module,
            commands::modules::get_project_modules,
            commands::modules::get_module_with_meta,
            commands::modules::update_module,
            commands::modules::delete_module,
            commands::modules::add_issue_to_module,
            commands::modules::remove_issue_from_module,
            commands::modules::get_module_issues,

            // Page commands
            commands::pages::create_page,
            commands::pages::get_page,
            commands::pages::get_project_pages,
            commands::pages::update_page,
            commands::pages::delete_page,
            commands::pages::search_pages,
            commands::pages::create_page_link,
            commands::pages::get_page_backlinks,
            commands::pages::delete_page_links_from,

            // View commands
            commands::views::create_view,
            commands::views::get_project_views,
            commands::views::update_view,
            commands::views::delete_view,
        ])
        .setup(|app| {
            let app_handle = app.handle().clone();
            let app_data_dir = app_handle.path().app_data_dir()
                .expect("Failed to get app data directory");

            let db_path = app_data_dir.join("vallnotes_v3.db");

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
