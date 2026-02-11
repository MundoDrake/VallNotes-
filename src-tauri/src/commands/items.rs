use tauri::State;
use crate::AppState;
use crate::models::*;
use crate::uuid::generate_id;
use std::path::Path;
use sha2::{Sha256, Digest};

#[tauri::command]
pub async fn get_item(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<Option<Item>, String> {
    let db = state.db.lock().await;
    db.get_item(&item_id)
}

#[tauri::command]
pub async fn get_items_by_parent(
    state: State<'_, AppState>,
    parent_id: Option<String>,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.get_items_by_parent(parent_id.as_deref())
}

#[tauri::command]
pub async fn get_workspace_items(
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.get_workspace_items(&workspace_id)
}

#[tauri::command]
pub async fn create_item(
    state: State<'_, AppState>,
    workspace_id: String,
    workspace_path: String,
    parent_id: Option<String>,
    name: String,
    item_type: String,
    content: Option<serde_json::Value>,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    // Gerar ID
    let id = generate_id();
    
    // Construir path
    let path = if let Some(ref pid) = parent_id {
        let parent = db.get_item(pid)?.ok_or("Parent not found")?;
        format!("{}/{}", parent.path, name)
    } else {
        name.clone()
    };
    
    // Calcular hash se tiver conteúdo
    let content_hash = content.as_ref().map(|c| {
        let mut hasher = Sha256::new();
        hasher.update(c.to_string().as_bytes());
        format!("{:x}", hasher.finalize())
    });
    
    let now = chrono::Utc::now().timestamp_millis();
    
    let item = Item {
        id: id.clone(),
        workspace_id,
        path,
        item_type: match item_type.as_str() {
            "folder" => ItemType::Folder,
            "file" => ItemType::File,
            "database" => ItemType::Database,
            _ => ItemType::File,
        },
        title: Some(name),
        properties: serde_json::json!({}),
        content_hash,
        created_at: now,
        updated_at: now,
        parent_id: parent_id.clone(),
    };
    
    // Salvar no DB
    db.insert_item(&item)?;
    
    // Salvar no filesystem se tiver conteúdo
    if let Some(content) = content {
        let full_path = format!("{}/{}", workspace_path, item.path);
        
        // Garantir que diretório pai existe
        if let Some(parent) = Path::new(&full_path).parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        
        // Enriquecer JSON com metadados
        let enriched_content = serde_json::json!({
            "id": &id,
            "title": &item.title,
            "blocks": content.get("blocks").unwrap_or(&serde_json::json!([])),
            "properties": content.get("properties").unwrap_or(&serde_json::json!([])),
            "parent_id": &parent_id,
            "created_at": now,
            "updated_at": now,
            "version": "2.0",
        });
        
        std::fs::write(
            &full_path,
            serde_json::to_string_pretty(&enriched_content).map_err(|e| e.to_string())?
        ).map_err(|e| e.to_string())?;
    }
    
    Ok(item)
}

#[tauri::command]
pub async fn update_item(
    state: State<'_, AppState>,
    item: Item,
    content: Option<serde_json::Value>,
    workspace_path: String,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    // Atualizar hash se tiver conteúdo
    let mut updated_item = item.clone();
    if let Some(ref c) = content {
        let mut hasher = Sha256::new();
        hasher.update(c.to_string().as_bytes());
        updated_item.content_hash = Some(format!("{:x}", hasher.finalize()));
        updated_item.updated_at = chrono::Utc::now().timestamp_millis();
    }
    
    // Atualizar no DB
    db.insert_item(&updated_item)?;
    
    // Atualizar no filesystem
    if let Some(content) = content {
        let full_path = format!("{}/{}", workspace_path, updated_item.path);
        
        let enriched_content = serde_json::json!({
            "id": &updated_item.id,
            "title": &updated_item.title,
            "blocks": content.get("blocks").unwrap_or(&serde_json::json!([])),
            "properties": &updated_item.properties,
            "parent_id": &updated_item.parent_id,
            "created_at": updated_item.created_at,
            "updated_at": updated_item.updated_at,
            "version": "2.0",
        });
        
        std::fs::write(
            &full_path,
            serde_json::to_string_pretty(&enriched_content).map_err(|e| e.to_string())?
        ).map_err(|e| e.to_string())?;
    }
    
    Ok(updated_item)
}

#[tauri::command]
pub async fn update_item_property(
    state: State<'_, AppState>,
    item_id: String,
    property_name: String,
    value: serde_json::Value,
    workspace_path: String,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    // Buscar item
    let mut item = db.get_item(&item_id)?.ok_or("Item not found")?;
    
    // Atualizar propriedade
    let mut props = item.properties.as_object_mut()
        .ok_or("Invalid properties")?.clone();
    props.insert(property_name, value);
    item.properties = serde_json::Value::Object(props);
    item.updated_at = chrono::Utc::now().timestamp_millis();
    
    // Se for arquivo, atualizar no FS também
    if item.item_type == ItemType::File || item.item_type == ItemType::Database {
        let full_path = format!("{}/{}", workspace_path, item.path);
        
        if Path::new(&full_path).exists() {
            let content = std::fs::read_to_string(&full_path).map_err(|e| e.to_string())?;
            let mut file_data: serde_json::Value = serde_json::from_str(&content)
                .map_err(|e| e.to_string())?;
            
            // Atualizar propriedades no JSON
            if let Some(obj) = file_data.as_object_mut() {
                obj.insert("properties".to_string(), item.properties.clone());
                obj.insert("updated_at".to_string(), serde_json::json!(item.updated_at));
            }
            
            std::fs::write(&full_path, serde_json::to_string_pretty(&file_data).map_err(|e| e.to_string())?)
                .map_err(|e| e.to_string())?;
        }
    }
    
    // Salvar no DB
    db.insert_item(&item)?;
    
    Ok(item)
}

#[tauri::command]
pub async fn move_item(
    state: State<'_, AppState>,
    item_id: String,
    new_parent_id: Option<String>,
    new_path: String,
    workspace_path: String,
) -> Result<Item, String> {
    let db = state.db.lock().await;
    
    let mut item = db.get_item(&item_id)?.ok_or("Item not found")?;
    let old_full_path = format!("{}/{}", workspace_path, item.path);
    
    // Atualizar parent e path
    item.parent_id = new_parent_id;
    item.path = new_path.clone();
    item.updated_at = chrono::Utc::now().timestamp_millis();
    
    // Mover arquivo no filesystem
    let new_full_path = format!("{}/{}", workspace_path, new_path);
    if Path::new(&old_full_path).exists() {
        // Garantir que diretório destino existe
        if let Some(parent) = Path::new(&new_full_path).parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        
        std::fs::rename(&old_full_path, &new_full_path).map_err(|e| e.to_string())?;
        
        // Atualizar parent_id no JSON
        let content = std::fs::read_to_string(&new_full_path).map_err(|e| e.to_string())?;
        let mut file_data: serde_json::Value = serde_json::from_str(&content)
            .map_err(|e| e.to_string())?;
        
        if let Some(obj) = file_data.as_object_mut() {
            obj.insert("parent_id".to_string(), serde_json::json!(&item.parent_id));
            obj.insert("updated_at".to_string(), serde_json::json!(item.updated_at));
        }
        
        std::fs::write(&new_full_path, serde_json::to_string_pretty(&file_data).map_err(|e| e.to_string())?)
            .map_err(|e| e.to_string())?;
    }
    
    // Atualizar no DB
    db.insert_item(&item)?;
    
    Ok(item)
}

#[tauri::command]
pub async fn delete_item(
    state: State<'_, AppState>,
    item_id: String,
    workspace_path: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    
    let item = db.get_item(&item_id)?.ok_or("Item not found")?;
    
    // Deletar do filesystem
    let full_path = format!("{}/{}", workspace_path, item.path);
    if Path::new(&full_path).exists() {
        if item.item_type == ItemType::Folder || item.item_type == ItemType::Database {
            std::fs::remove_dir_all(&full_path).map_err(|e| e.to_string())?;
        } else {
            std::fs::remove_file(&full_path).map_err(|e| e.to_string())?;
        }
    }
    
    // Deletar do DB (cascade vai deletar filhos e relações)
    db.delete_item(&item_id)?;
    
    Ok(())
}

#[tauri::command]
pub async fn search_items(
    state: State<'_, AppState>,
    workspace_id: String,
    query: String,
) -> Result<Vec<Item>, String> {
    let db = state.db.lock().await;
    db.search_items(&workspace_id, &query)
}
