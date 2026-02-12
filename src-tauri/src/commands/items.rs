use tauri::State;
use crate::AppState;
use crate::models::*;
use crate::uuid::generate_id;
use std::path::Path;
use std::fs;

// ============================================
// Item CRUD Commands
// ============================================

#[tauri::command]
pub async fn create_item(
    state: State<'_, AppState>,
    dto: CreateItemDto,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    let id = generate_id();
    let now = chrono::Utc::now().timestamp_millis();
    
    let item = Item {
        id: id.clone(),
        workspace_id: dto.workspace_id,
        parent_id: dto.parent_id,
        item_type: dto.item_type,
        title: Some(dto.title),
        status: dto.status,
        priority: dto.priority,
        due_date: dto.due_date,
        properties: dto.properties.unwrap_or_else(|| serde_json::json!({})),
        created_at: now,
        updated_at: now,
    };
    
    // Salvar no DB
    db.create_item(&item)?;
    
    // Se tiver conteúdo, salvar também
    if let Some(content) = dto.content {
        db.save_content(&id, &content)?;
    }
    
    Ok(item)
}

#[tauri::command]
pub async fn get_item(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<Option<Item>, String> {
    let db = state.db.lock().await;
    db.get_item(&item_id)
}

#[tauri::command]
pub async fn get_item_with_content(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<Option<ItemWithContent>, String> {
    let db = state.db.lock().await;
    
    let item = db.get_item(&item_id)?;
    
    if let Some(item) = item {
        let content = db.load_content(&item_id)?.map(|c| c.content);
        Ok(Some(ItemWithContent { item, content }))
    } else {
        Ok(None)
    }
}

#[tauri::command]
pub async fn get_items(
    state: State<'_, AppState>,
    filters: ItemFilters,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.get_items(&filters)
}

#[tauri::command]
pub async fn get_items_by_parent(
    state: State<'_, AppState>,
    parent_id: Option<String>,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.get_items(&ItemFilters {
        parent_id,
        ..Default::default()
    })
}

#[tauri::command]
pub async fn get_workspace_items(
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.get_items(&ItemFilters {
        workspace_id: Some(workspace_id),
        ..Default::default()
    })
}

#[tauri::command]
pub async fn update_item(
    state: State<'_, AppState>,
    item: Item,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    let mut updated_item = item.clone();
    updated_item.updated_at = chrono::Utc::now().timestamp_millis();
    
    db.update_item(&updated_item)?;
    Ok(updated_item)
}

#[tauri::command]
pub async fn update_item_properties(
    state: State<'_, AppState>,
    item_id: String,
    updates: ItemPropertyUpdate,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    db.update_item_properties(&item_id, &updates)?;
    
    db.get_item(&item_id)?
        .ok_or_else(|| "Item not found after update".to_string())
}

#[tauri::command]
pub async fn delete_item(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_item(&item_id)
}

#[tauri::command]
pub async fn batch_delete_items(
    state: State<'_, AppState>,
    item_ids: Vec<String>,
) -> Result<(), String> {
    let mut db = state.db.lock().await;
    db.batch_delete_items(&item_ids)
}

// ============================================
// Content Commands
// ============================================

#[tauri::command]
pub async fn save_content(
    state: State<'_, AppState>,
    item_id: String,
    content: serde_json::Value,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.save_content(&item_id, &content)
}

#[tauri::command]
pub async fn load_content(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<Option<serde_json::Value>, String> {
    let db = state.db.lock().await;
    Ok(db.load_content(&item_id)?.map(|c| c.content))
}

// ============================================
// Search Commands
// ============================================

#[tauri::command]
pub async fn search_items(
    state: State<'_, AppState>,
    workspace_id: String,
    query: String,
    limit: Option<i64>,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.search_items(&workspace_id, &query, limit)
}

// ============================================
// Migration Commands (File System -> SQLite)
// ============================================

#[tauri::command]
pub async fn migrate_from_filesystem(
    state: State<'_, AppState>,
    workspace_id: String,
    workspace_path: String,
) -> Result<MigrationResult, String> {
    let db = state.db.lock().await;
    
    let start_time = std::time::Instant::now();
    
    // Verificar se já migrou
    if let Some(status) = db.get_migration_status(&workspace_id)? {
        if status.status == "completed" {
            return Ok(MigrationResult {
                total_files: status.total_items as usize,
                migrated: 0,
                failed: 0,
                backup_path: format!("{}/_backup", workspace_path),
                duration_ms: 0,
            });
        }
    }
    
    // Marcar como migrando
    db.set_migration_status(&workspace_id, &MigrationStatus {
        workspace_id: workspace_id.clone(),
        migrated_at: chrono::Utc::now().timestamp_millis(),
        total_items: 0,
        status: "migrating".to_string(),
    })?;
    
    // Criar diretório de backup
    let backup_path = format!("{}/_backup", workspace_path);
    fs::create_dir_all(&backup_path).map_err(|e| format!("Failed to create backup dir: {}", e))?;
    
    let mut total_files = 0usize;
    let mut migrated = 0usize;
    let mut failed = 0usize;
    
    // Função recursiva para processar diretórios
    fn process_directory(
        db: &crate::db::Database,
        workspace_id: &str,
        parent_id: Option<String>,
        dir_path: &Path,
        backup_path: &str,
        workspace_base: &str,
        total: &mut usize,
        migrated: &mut usize,
        failed: &mut usize,
    ) -> Result<(), String> {
        if !dir_path.exists() || !dir_path.is_dir() {
            return Ok(());
        }
        
        for entry in fs::read_dir(dir_path).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            let file_name = entry.file_name().to_string_lossy().to_string();
            
            // Ignorar diretórios especiais
            if file_name.starts_with('_') || file_name.starts_with('.') {
                continue;
            }
            
            *total += 1;
            
            if path.is_dir() {
                // Criar folder no DB
                let folder_id = generate_id();
                let now = chrono::Utc::now().timestamp_millis();
                
                let folder = Item {
                    id: folder_id.clone(),
                    workspace_id: workspace_id.to_string(),
                    parent_id: parent_id.clone(),
                    item_type: ItemType::Folder,
                    title: Some(file_name.clone()),
                    status: None,
                    priority: None,
                    due_date: None,
                    properties: serde_json::json!({}),
                    created_at: now,
                    updated_at: now,
                };
                
                if let Err(e) = db.create_item(&folder) {
                    eprintln!("Failed to create folder {}: {}", file_name, e);
                    *failed += 1;
                    continue;
                }
                
                *migrated += 1;
                
                // Processar recursivamente
                if let Err(e) = process_directory(
                    db, workspace_id, Some(folder_id), &path, 
                    backup_path, workspace_base, total, migrated, failed
                ) {
                    eprintln!("Error processing directory {}: {}", file_name, e);
                }
            } else if path.extension().map(|e| e == "json").unwrap_or(false) {
                // Processar arquivo JSON
                match fs::read_to_string(&path) {
                    Ok(content) => {
                        match serde_json::from_str::<serde_json::Value>(&content) {
                            Ok(json) => {
                                let file_id = json.get("id")
                                    .and_then(|v| v.as_str())
                                    .map(|s| s.to_string())
                                    .unwrap_or_else(generate_id);
                                
                                let now = chrono::Utc::now().timestamp_millis();
                                
                                // Extrair propriedades do JSON antigo
                                let title = json.get("title")
                                    .and_then(|v| v.as_str())
                                    .map(|s| s.to_string())
                                    .or(Some(file_name.replace(".json", "")));
                                
                                let item_type = if file_name.ends_with("-config.json") {
                                    ItemType::Database
                                } else {
                                    ItemType::File
                                };
                                
                                // Extrair status/priority do properties antigo
                                let properties = json.get("properties")
                                    .cloned()
                                    .unwrap_or_else(|| serde_json::json!({}));
                                
                                let status = properties.get("status")
                                    .and_then(|v| v.as_str())
                                    .map(|s| s.to_string());
                                
                                let priority = properties.get("priority")
                                    .and_then(|v| v.as_str())
                                    .and_then(|s| match s {
                                        "lowest" => Some(1),
                                        "low" => Some(2),
                                        "medium" => Some(3),
                                        "high" => Some(4),
                                        "urgent" => Some(5),
                                        _ => None,
                                    });
                                
                                let item = Item {
                                    id: file_id.clone(),
                                    workspace_id: workspace_id.to_string(),
                                    parent_id: parent_id.clone(),
                                    item_type,
                                    title,
                                    status,
                                    priority,
                                    due_date: None,
                                    properties,
                                    created_at: json.get("created_at")
                                        .and_then(|v| v.as_i64())
                                        .unwrap_or(now),
                                    updated_at: json.get("updated_at")
                                        .and_then(|v| v.as_i64())
                                        .unwrap_or(now),
                                };
                                
                                if let Err(e) = db.create_item(&item) {
                                    eprintln!("Failed to create item {}: {}", file_name, e);
                                    *failed += 1;
                                    continue;
                                }
                                
                                // Salvar conteúdo do editor
                                let blocks = json.get("blocks")
                                    .cloned()
                                    .unwrap_or_else(|| serde_json::json!([]));
                                
                                if let Err(e) = db.save_content(&file_id, &blocks) {
                                    eprintln!("Failed to save content for {}: {}", file_name, e);
                                }
                                
                                *migrated += 1;
                                
                                // Mover para backup
                                let rel_path = path.strip_prefix(workspace_base)
                                    .map_err(|e| e.to_string())?;
                                let backup_file = Path::new(backup_path).join(rel_path);
                                
                                if let Some(parent) = backup_file.parent() {
                                    fs::create_dir_all(parent).ok();
                                }
                                
                                if let Err(e) = fs::rename(&path, &backup_file) {
                                    eprintln!("Failed to move {} to backup: {}", file_name, e);
                                }
                            }
                            Err(e) => {
                                eprintln!("Failed to parse JSON {}: {}", file_name, e);
                                *failed += 1;
                            }
                        }
                    }
                    Err(e) => {
                        eprintln!("Failed to read file {}: {}", file_name, e);
                        *failed += 1;
                    }
                }
            }
        }
        
        Ok(())
    }
    
    // Iniciar processamento
    let workspace_path_obj = Path::new(&workspace_path);
    process_directory(
        &db, &workspace_id, None, workspace_path_obj,
        &backup_path, &workspace_path, &mut total_files, &mut migrated, &mut failed
    )?;
    
    let duration = start_time.elapsed().as_millis() as u64;
    
    // Atualizar status de migração
    db.set_migration_status(&workspace_id, &MigrationStatus {
        workspace_id: workspace_id.clone(),
        migrated_at: chrono::Utc::now().timestamp_millis(),
        total_items: migrated as i32,
        status: if failed > 0 { "completed".to_string() } else { "completed".to_string() },
    })?;
    
    Ok(MigrationResult {
        total_files,
        migrated,
        failed,
        backup_path,
        duration_ms: duration,
    })
}

#[tauri::command]
pub async fn get_migration_status(
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<Option<MigrationStatus>, String> {
    let db = state.db.lock().await;
    db.get_migration_status(&workspace_id)
}

// ============================================
// Export Commands (SQLite -> File System)
// ============================================

#[tauri::command]
pub async fn export_workspace(
    state: State<'_, AppState>,
    workspace_id: String,
    export_path: String,
) -> Result<ExportResult, String> {
    let db = state.db.lock().await;
    
    let start_time = std::time::Instant::now();
    
    // Criar diretório de exportação
    let export_dir = Path::new(&export_path);
    fs::create_dir_all(export_dir).map_err(|e| format!("Failed to create export dir: {}", e))?;
    
    // Buscar todos os itens do workspace
    let items = db.get_items(&ItemFilters {
        workspace_id: Some(workspace_id.clone()),
        ..Default::default()
    })?;
    
    let mut exported = 0usize;
    
    // Exportar cada item
    for item in items {
        // Construir caminho baseado na hierarquia
        let path_parts = build_path(&db, &item)?;
        let file_name = format!("{}.json", sanitize_filename(&item.title.clone().unwrap_or_else(|| item.id.clone())));
        let full_path = export_dir.join(path_parts).join(&file_name);
        
        // Criar diretórios intermediários
        if let Some(parent) = full_path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("Failed to create directory: {}", e))?;
        }
        
        // Buscar conteúdo
        let content = db.load_content(&item.id)?.map(|c| c.content);
        
        // Criar objeto de exportação
        let export_data = serde_json::json!({
            "id": item.id,
            "title": item.title,
            "type": item.item_type.as_str(),
            "status": item.status,
            "priority": item.priority,
            "due_date": item.due_date,
            "properties": item.properties,
            "parent_id": item.parent_id,
            "created_at": item.created_at,
            "updated_at": item.updated_at,
            "blocks": content.unwrap_or_else(|| serde_json::json!([])),
            "version": "3.0"
        });
        
        // Salvar arquivo
        fs::write(&full_path, serde_json::to_string_pretty(&export_data).unwrap())
            .map_err(|e| format!("Failed to write file: {}", e))?;
        
        exported += 1;
    }
    
    let duration = start_time.elapsed().as_millis() as u64;
    
    Ok(ExportResult {
        workspace_id,
        exported_items: exported,
        export_path,
        duration_ms: duration,
    })
}

// Helper para construir caminho hierárquico
fn build_path(db: &crate::db::Database, item: &Item) -> Result<String, String> {
    let mut parts: Vec<String> = Vec::new();
    let mut current_id = item.parent_id.clone();
    
    while let Some(pid) = current_id {
        if let Some(parent) = db.get_item(&pid)? {
            if let Some(title) = &parent.title {
                parts.push(sanitize_filename(title));
            }
            current_id = parent.parent_id;
        } else {
            break;
        }
    }
    
    parts.reverse();
    Ok(parts.join("/"))
}

fn sanitize_filename(name: &str) -> String {
    name.chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '_',
            _ => c,
        })
        .collect()
}

// ============================================
// Legacy Commands (para compatibilidade)
// ============================================

#[tauri::command]
pub async fn move_item(
    state: State<'_, AppState>,
    item_id: String,
    new_parent_id: Option<String>,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    db.update_item_properties(&item_id, &ItemPropertyUpdate {
        parent_id: new_parent_id,
        ..Default::default()
    })?;
    
    db.get_item(&item_id)?
        .ok_or_else(|| "Item not found after move".to_string())
}
