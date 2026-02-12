use notify::{Config, Event, RecommendedWatcher, RecursiveMode, Watcher};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::{mpsc, Mutex};

use crate::models::Item;

/// Eventos emitidos para o Frontend
#[derive(Debug, Clone, serde::Serialize)]
#[serde(tag = "type", content = "payload")]
pub enum AppEvent {
    ItemUpdated { item: Item },
    ItemDeleted { id: String },
    RefreshWorkspace { workspace_id: String },
    BatchUpdate { items: Vec<Item>, deleted_ids: Vec<String> },
    ScanComplete { workspace_id: String },
}

/// Canal para enviar eventos do watcher para o processador

type EventReceiver = mpsc::UnboundedReceiver<(String, PathBuf, Event)>;

/// Estrutura para gerenciar watchers por workspace
pub struct WorkspaceWatchers {
    watchers: Arc<Mutex<HashMap<String, WatcherHandle>>>,
}

struct WatcherHandle {
    _watcher: RecommendedWatcher,
    _path: PathBuf,
}

impl WorkspaceWatchers {
    pub fn new() -> Self {
        Self {
            watchers: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    /// Inicia watcher para um workspace
    pub async fn start_watching(
        &self,
        app_handle: AppHandle,
        workspace_id: String,
        workspace_path: PathBuf,
    ) -> Result<(), String> {
        let mut watchers = self.watchers.lock().await;

        if watchers.contains_key(&workspace_id) {
            return Ok(());
        }

        let (tx, rx) = mpsc::unbounded_channel();
        let workspace_id_clone = workspace_id.clone();
        let workspace_path_clone = workspace_path.clone();

        // Configurar watcher
        let mut watcher = RecommendedWatcher::new(
            move |res: Result<Event, notify::Error>| {
                match res {
                    Ok(event) => {
                        let _ = tx.send((workspace_id_clone.clone(), workspace_path_clone.clone(), event));
                    }
                    Err(e) => println!("[Watcher] Watch error: {:?}", e),
                }
            },
            Config::default().with_poll_interval(std::time::Duration::from_secs(2)),
        ).map_err(|e| e.to_string())?;

        // Iniciar monitoramento
        watcher.watch(&workspace_path, RecursiveMode::Recursive)
            .map_err(|e| e.to_string())?;

        watchers.insert(workspace_id.clone(), WatcherHandle {
            _watcher: watcher,
            _path: workspace_path.clone(),
        });

        // Iniciar processador de eventos em background
        let app_handle_clone = app_handle.clone();
        tauri::async_runtime::spawn(async move {
            process_events(app_handle_clone, rx).await;
        });

        println!("[Watcher] Iniciado para workspace: {}", workspace_id);
        Ok(())
    }

    /// Para watcher de um workspace
    pub async fn stop_watching(
        &self,
        _app_handle: AppHandle,
        workspace_id: &str,
    ) -> Result<(), String> {
        let mut watchers = self.watchers.lock().await;
        
        if watchers.remove(workspace_id).is_some() {
            println!("[Watcher] Parado para workspace: {}", workspace_id);
        }

        Ok(())
    }
}


use crate::AppState;


async fn process_events(app_handle: AppHandle, mut rx: EventReceiver) {
    while let Some((workspace_id, _workspace_root, event)) = rx.recv().await {
        
        // Debounce simples (TODO: Melhorar com notify-debouncer)
        
        let mut should_scan = false;
        let mut files_to_update = Vec::new();

        for path in event.paths {
            if should_ignore(&path) {
                continue;
            }

            // Se for diretório ou alteração estrutural, agenda scan
            if path.is_dir() {
                should_scan = true;
                continue;
            }

            match event.kind {
                notify::EventKind::Create(_) | notify::EventKind::Remove(_) | notify::EventKind::Any => {
                     // Criação/Remoção altera estrutura -> Scan
                     should_scan = true;
                }
                notify::EventKind::Modify(_) => {
                    // Modificação de arquivo JSON -> Tenta update direto
                    if path.extension().map_or(false, |e| e == "json") {
                        files_to_update.push(path);
                    }
                }
                _ => { should_scan = true; }
            }
        }

        if should_scan {
            println!("[Watcher] Estrutura alterada no workspace {}. Iniciando Scan...", workspace_id);
            if let Err(e) = crate::commands::scan::scan_workspace(
                app_handle.clone(), 
                app_handle.state::<AppState>(), 
                workspace_id.clone()
            ).await {
                println!("[Watcher] Erro no Scan automático: {}", e);
            } else {
                 let _ = app_handle.emit("scan-complete", &workspace_id);
            }
        } else {
            // Processar atualizações de arquivos individuais
            for path in files_to_update {
                 handle_file_update(&app_handle, &workspace_id, &path).await;
            }
        }
    }
}

async fn handle_file_update(
    app_handle: &AppHandle, 
    workspace_id: &str, 
    abs_path: &Path, 
) {
    // Lê arquivo, extrai ID e Upsert
    // Requer lógica similar ao scan.rs (ler json, extrair campos)
    // Para simplificar e evitar duplicação de código com scan.rs, 
    // vamos chamar scan_workspace também para modificações por enquanto.
    // O Scan é otimizado (upsert), então não deve ser muito custoso para 1 arquivo.
    
    // TODO: Extrair lógica de 'parse_item_from_file' do scan.rs para shared function
    
    println!("[Watcher] Arquivo alterado: {:?}. Re-scaneando workspace...", abs_path);
    if let Err(e) = crate::commands::scan::scan_workspace(
        app_handle.clone(), 
        app_handle.state::<AppState>(), 
        workspace_id.to_string()
    ).await {
         println!("[Watcher] Erro no Update automático: {}", e);
    } else {
         let _ = app_handle.emit("scan-complete", &workspace_id);
    }
}


/// Verifica se deve ignorar arquivo
fn should_ignore(path: &Path) -> bool {
    let name = match path.file_name() {
        Some(n) => n.to_string_lossy(),
        None => return true,
    };

    if name.starts_with('.') || name.ends_with("~") || name.ends_with(".tmp") {
        return true;
    }

    let path_str = path.to_string_lossy();
    path_str.contains("node_modules") || 
    path_str.contains(".git") || 
    path_str.contains("target")
}

/// Command: Inicia watcher
#[tauri::command]
pub async fn start_watching(
    _app_handle: AppHandle,
    state: tauri::State<'_, crate::AppState>,
    workspace_id: String,
    _workspace_path: String,
) -> Result<(), String> {
    let watchers = state.watchers.lock().await;
    watchers
        .start_watching(_app_handle, workspace_id, PathBuf::from(_workspace_path))
        .await
}

/// Command: Para watcher
#[tauri::command]
pub async fn stop_watching(
    _app_handle: AppHandle,
    state: tauri::State<'_, crate::AppState>,
    workspace_id: String,
) -> Result<(), String> {
    let watchers = state.watchers.lock().await;
    watchers.stop_watching(_app_handle, &workspace_id).await
}
