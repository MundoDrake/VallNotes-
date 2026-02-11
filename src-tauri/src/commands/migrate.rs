use tauri::State;
use crate::AppState;
use crate::models::*;
use crate::uuid::generate_id;
use sha2::{Sha256, Digest};
use walkdir::WalkDir;

#[tauri::command]
pub async fn scan_and_index_workspace(
    state: State<'_, AppState>,
    workspace_id: String,
    workspace_path: String,
) -> Result<MigrationResult, String> {
    let db = state.db.lock().await;
    let start_time = std::time::Instant::now();
    
    let mut total_files = 0usize;
    let mut migrated = 0usize;
    let mut already_had_id = 0usize;
    let mut failed = 0usize;
    
    println!("[Migration] Starting scan of workspace: {}", workspace_path);
    
    // Percorrer todos os arquivos .json
    for entry in WalkDir::new(&workspace_path)
        .follow_links(true)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let path = entry.path();
        
        if path.extension().and_then(|s| s.to_str()) != Some("json") {
            continue;
        }
        
        if path.file_name() == Some(std::ffi::OsStr::new(".folder-config.json")) {
            continue;
        }
        
        total_files += 1;
        
        // Ler arquivo
        let content = match std::fs::read_to_string(path) {
            Ok(c) => c,
            Err(e) => {
                eprintln!("[Migration] Failed to read {}: {}", path.display(), e);
                failed += 1;
                continue;
            }
        };
        
        let mut file_data: serde_json::Value = match serde_json::from_str(&content) {
            Ok(d) => d,
            Err(e) => {
                eprintln!("[Migration] Failed to parse {}: {}", path.display(), e);
                failed += 1;
                continue;
            }
        };
        
        // Verificar se já tem ID
        let item_id = if let Some(id) = file_data.get("id").and_then(|v| v.as_str()) {
            already_had_id += 1;
            id.to_string()
        } else {
            // Gerar novo ID v7
            let new_id = generate_id();
            
            // Injetar no JSON
            if let Some(obj) = file_data.as_object_mut() {
                obj.insert("id".to_string(), serde_json::json!(&new_id));
                obj.insert("version".to_string(), serde_json::json!("2.0"));
                
                // Adicionar timestamps se não existirem
                if !obj.contains_key("created_at") {
                    let now = chrono::Utc::now().timestamp_millis();
                    obj.insert("created_at".to_string(), serde_json::json!(now));
                    obj.insert("updated_at".to_string(), serde_json::json!(now));
                }
            }
            
            // Salvar arquivo atualizado
            if let Err(e) = std::fs::write(path, serde_json::to_string_pretty(&file_data).unwrap()) {
                eprintln!("[Migration] Failed to write {}: {}", path.display(), e);
                failed += 1;
                continue;
            }
            
            migrated += 1;
            new_id
        };
        
        // Calcular hash
        let mut hasher = Sha256::new();
        hasher.update(content.as_bytes());
        let content_hash = format!("{:x}", hasher.finalize());
        
        // Extrair metadados
        let title = file_data.get("title").and_then(|v| v.as_str()).map(|s| s.to_string());
        let parent_id = file_data.get("parent_id").and_then(|v| v.as_str()).map(|s| s.to_string());
        let properties = file_data.get("properties").cloned().unwrap_or(serde_json::json!({}));
        
        let created_at = file_data.get("created_at")
            .and_then(|v| v.as_i64())
            .unwrap_or_else(|| chrono::Utc::now().timestamp_millis());
        
        let updated_at = file_data.get("updated_at")
            .and_then(|v| v.as_i64())
            .unwrap_or(created_at);
        
        // Calcular path relativo
        let relative_path = path.strip_prefix(&workspace_path)
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .to_string();
        
        // Criar item
        let item = Item {
            id: item_id,
            workspace_id: workspace_id.clone(),
            path: relative_path,
            item_type: ItemType::File,
            title,
            properties,
            content_hash: Some(content_hash),
            created_at,
            updated_at,
            parent_id,
        };
        
        // Inserir no DB
        if let Err(e) = db.insert_item(&item) {
            eprintln!("[Migration] Failed to insert item {}: {}", item.id, e);
            failed += 1;
        }
    }
    
    // Atualizar status de migração
    let duration = start_time.elapsed().as_millis() as u64;
    
    let status = MigrationStatus {
        workspace_id: workspace_id.clone(),
        migrated_at: chrono::Utc::now().timestamp_millis(),
        total_files: total_files as i32,
        status: "completed".to_string(),
    };
    
    if let Err(e) = db.set_migration_status(&workspace_id, &status) {
        eprintln!("[Migration] Failed to set migration status: {}", e);
    }
    
    println!("[Migration] Completed in {}ms", duration);
    println!("[Migration] Total: {}, Migrated: {}, Already had ID: {}, Failed: {}",
        total_files, migrated, already_had_id, failed);
    
    Ok(MigrationResult {
        total_files,
        migrated,
        already_had_id,
        failed,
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

#[tauri::command]
pub async fn rebuild_database_from_files(
    state: State<'_, AppState>,
    workspace_id: String,
    workspace_path: String,
) -> Result<MigrationResult, String> {
    // Esta função reconstrói o banco de dados completo a partir dos arquivos JSON
    // Útil em caso de corrupção do SQLite
    
    let db = state.db.lock().await;
    let start_time = std::time::Instant::now();
    
    // Limpar tabela de items para este workspace
    // TODO: Implementar limpeza
    
    let mut total_files = 0usize;
    let mut migrated = 0usize;
    let mut failed = 0usize;
    
    for entry in WalkDir::new(&workspace_path)
        .follow_links(true)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let path = entry.path();
        
        if path.extension().and_then(|s| s.to_str()) != Some("json") {
            continue;
        }
        
        total_files += 1;
        
        // Ler e processar arquivo
        if let Ok(content) = std::fs::read_to_string(path) {
            if let Ok(file_data) = serde_json::from_str::<serde_json::Value>(&content) {
                if let Some(id) = file_data.get("id").and_then(|v| v.as_str()) {
                    // Extrair todos os metadados do JSON
                    let title = file_data.get("title").and_then(|v| v.as_str()).map(|s| s.to_string());
                    let parent_id = file_data.get("parent_id").and_then(|v| v.as_str()).map(|s| s.to_string());
                    let properties = file_data.get("properties").cloned().unwrap_or(serde_json::json!({}));
                    
                    let created_at = file_data.get("created_at")
                        .and_then(|v| v.as_i64())
                        .unwrap_or_else(|| chrono::Utc::now().timestamp_millis());
                    
                    let updated_at = file_data.get("updated_at")
                        .and_then(|v| v.as_i64())
                        .unwrap_or(created_at);
                    
                    let relative_path = path.strip_prefix(&workspace_path)
                        .unwrap_or(path)
                        .to_string_lossy()
                        .to_string();
                    
                    let item = Item {
                        id: id.to_string(),
                        workspace_id: workspace_id.clone(),
                        path: relative_path,
                        item_type: ItemType::File,
                        title,
                        properties,
                        content_hash: None, // Recalcular se necessário
                        created_at,
                        updated_at,
                        parent_id,
                    };
                    
                    if db.insert_item(&item).is_ok() {
                        migrated += 1;
                    } else {
                        failed += 1;
                    }
                }
            }
        }
    }
    
    let duration = start_time.elapsed().as_millis() as u64;
    
    Ok(MigrationResult {
        total_files,
        migrated,
        already_had_id: 0,
        failed,
        duration_ms: duration,
    })
}
