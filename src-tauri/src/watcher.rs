use notify::{Config, Event, RecommendedWatcher, RecursiveMode, Watcher};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::{mpsc, Mutex};
use sha2::{Sha256, Digest};
use uuid::Uuid;
use chrono::Utc;

use crate::db::Database;
use crate::models::{Item, ItemType};

/// Eventos emitidos para o Frontend
#[derive(Debug, Clone, serde::Serialize)]
#[serde(tag = "type", content = "payload")]
pub enum AppEvent {
    ItemUpdated { item: Item },
    ItemDeleted { id: String, path: String },
    RefreshWorkspace { workspace_id: String },
    BatchUpdate { items: Vec<Item>, deleted_ids: Vec<String> },
}

/// Canal para enviar eventos do watcher para o processador
type EventSender = mpsc::UnboundedSender<(String, PathBuf, Event)>;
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
            println!("[Watcher] Ja existe watcher para workspace: {}", workspace_id);
            return Ok(());
        }

        // Criar canal para comunicacao entre threads
        let (tx, mut rx): (EventSender, EventReceiver) = mpsc::unbounded_channel();

        // Clonar para o closure
        let workspace_id_for_watcher = workspace_id.clone();
        let workspace_path_for_watcher = workspace_path.clone();

        // Criar watcher com canal
        let tx_for_watcher = tx.clone();
        let mut watcher = RecommendedWatcher::new(
            move |res: Result<Event, notify::Error>| {
                if let Ok(event) = res {
                    // Enviar evento pelo canal (nao bloqueante)
                    let _ = tx_for_watcher.send((workspace_id_for_watcher.clone(), workspace_path_for_watcher.clone(), event));
                }
            },
            Config::default(),
        ).map_err(|e| format!("Falha ao criar watcher: {}", e))?;

        watcher
            .watch(&workspace_path, RecursiveMode::Recursive)
            .map_err(|e| format!("Falha ao iniciar watching: {}", e))?;

        println!(
            "[Watcher] Iniciado para workspace: {} em {:?}",
            workspace_id, workspace_path
        );

        // Spawn task para processar eventos do canal
        let app_handle_clone = app_handle.clone();
        tokio::spawn(async move {
            while let Some((ws_id, ws_path, event)) = rx.recv().await {
                process_event(&app_handle_clone, &ws_id, &ws_path, event).await;
            }
        });

        watchers.insert(workspace_id.clone(), WatcherHandle {
            _watcher: watcher,
            _path: workspace_path,
        });

        app_handle
            .emit("watcher-started", &workspace_id)
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    /// Para watcher de um workspace
    pub async fn stop_watching(
        &self,
        app_handle: AppHandle,
        workspace_id: &str,
    ) -> Result<(), String> {
        let mut watchers = self.watchers.lock().await;
        
        if watchers.remove(workspace_id).is_some() {
            println!("[Watcher] Parado para workspace: {}", workspace_id);
            app_handle
                .emit("watcher-stopped", workspace_id)
                .map_err(|e| e.to_string())?;
        }

        Ok(())
    }
}

/// Processa um evento individual
async fn process_event(
    app_handle: &AppHandle,
    workspace_id: &str,
    workspace_path: &Path,
    event: Event,
) {
    match event.kind {
        notify::EventKind::Create(_) => {
            for path in event.paths {
                if let Some(item) = process_create_event(app_handle, workspace_id, workspace_path, &path).await {
                    let _ = app_handle.emit("fs-change", AppEvent::ItemUpdated { item });
                }
            }
        }
        notify::EventKind::Modify(_) => {
            for path in event.paths {
                if let Some(item) = process_modify_event(app_handle, workspace_id, workspace_path, &path).await {
                    let _ = app_handle.emit("fs-change", AppEvent::ItemUpdated { item });
                }
            }
        }
        notify::EventKind::Remove(_) => {
            for path in event.paths {
                let path_str = path.to_string_lossy().to_string();
                let _ = app_handle.emit("fs-change", AppEvent::ItemDeleted { 
                    id: path_str.clone(), 
                    path: path_str 
                });
            }
        }
        _ => {}
    }
}

/// Processa criacao de arquivo/pasta (versao que adquire db dentro)
async fn process_create_event(
    app_handle: &AppHandle,
    workspace_id: &str,
    workspace_path: &Path,
    path: &Path,
) -> Option<Item> {
    if should_ignore(path) {
        return None;
    }

    let relative_path = path.strip_prefix(workspace_path).ok()?;
    let path_str = relative_path.to_string_lossy().to_string();

    // Criar item primeiro (sem precisar do db)
    let item = create_item(workspace_id, workspace_path, path).await?;
    
    // Agora adquirir db e inserir
    let state = app_handle.state::<crate::AppState>();
    let db_guard = state.db.lock().await;
    
    // Verificar se ja existe
    if let Ok(Some(existing)) = db_guard.get_item_by_path(workspace_id, &path_str) {
        return Some(existing);
    }
    
    // Inserir no banco
    if let Err(e) = db_guard.insert_item(&item) {
        eprintln!("[Watcher] Erro ao inserir: {}", e);
        return None;
    }

    println!("[Watcher] Criado: {} - {}", item.id, item.path);
    Some(item)
}

/// Processa modificacao (versao que adquire db dentro)
async fn process_modify_event(
    app_handle: &AppHandle,
    workspace_id: &str,
    workspace_path: &Path,
    path: &Path,
) -> Option<Item> {
    if should_ignore(path) {
        return None;
    }

    let relative_path = path.strip_prefix(workspace_path).ok()?;
    let path_str = relative_path.to_string_lossy().to_string();

    let state = app_handle.state::<crate::AppState>();
    let db_guard = state.db.lock().await;

    let existing = match db_guard.get_item_by_path(workspace_id, &path_str) {
        Ok(Some(item)) => item,
        _ => {
            // Se nao existe, tratar como criacao
            drop(db_guard);
            return process_create_event(app_handle, workspace_id, workspace_path, path).await;
        }
    };

    let new_hash = calculate_hash(path).await?;

    if existing.content_hash.as_ref() != Some(&new_hash) {
        let mut updated = existing.clone();
        updated.content_hash = Some(new_hash);
        updated.updated_at = Utc::now().timestamp_millis();

        if let Err(e) = db_guard.update_item(&updated) {
            eprintln!("[Watcher] Erro ao atualizar: {}", e);
            return None;
        }

        println!("[Watcher] Atualizado: {} - {}", updated.id, updated.path);
        return Some(updated);
    }

    Some(existing)
}



/// Cria um Item
async fn create_item(
    workspace_id: &str,
    workspace_path: &Path,
    path: &Path,
) -> Option<Item> {
    let metadata = tokio::fs::metadata(path).await.ok()?;
    let relative_path = path.strip_prefix(workspace_path).ok()?;
    let path_str = relative_path.to_string_lossy().to_string();

    let is_dir = metadata.is_dir();
    let title = if is_dir {
        None
    } else {
        path.file_stem()?.to_string_lossy().to_string().into()
    };

    Some(Item {
        id: Uuid::new_v4().to_string(),
        workspace_id: workspace_id.to_string(),
        path: path_str,
        item_type: if is_dir { ItemType::Folder } else { ItemType::File },
        title,
        properties: serde_json::json!({}),
        content_hash: if is_dir { None } else { calculate_hash(path).await },
        created_at: Utc::now().timestamp_millis(),
        updated_at: Utc::now().timestamp_millis(),
        parent_id: None,
    })
}

/// Calcula hash do arquivo
async fn calculate_hash(path: &Path) -> Option<String> {
    if !path.is_file() {
        return None;
    }
    let content = tokio::fs::read(path).await.ok()?;
    let mut hasher = Sha256::new();
    hasher.update(&content);
    Some(format!("{:x}", hasher.finalize()))
}

/// Verifica se deve ignorar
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
    app_handle: AppHandle,
    state: tauri::State<'_, crate::AppState>,
    workspace_id: String,
    workspace_path: String,
) -> Result<(), String> {
    let watchers = state.watchers.lock().await;
    watchers
        .start_watching(app_handle, workspace_id, PathBuf::from(workspace_path))
        .await
}

/// Command: Para watcher
#[tauri::command]
pub async fn stop_watching(
    app_handle: AppHandle,
    state: tauri::State<'_, crate::AppState>,
    workspace_id: String,
) -> Result<(), String> {
    let watchers = state.watchers.lock().await;
    watchers.stop_watching(app_handle, &workspace_id).await
}
