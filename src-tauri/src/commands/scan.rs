use crate::AppState;
use crate::models::{Item, ItemType, ItemFilters};
use tauri::{AppHandle, State};
use std::path::{Path, PathBuf};
use std::fs;
use std::collections::{HashMap, HashSet};
use walkdir::WalkDir;
use uuid::Uuid;
use chrono::Utc;

#[tauri::command]
pub async fn scan_workspace(
    _app: AppHandle,
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<(), String> {
    println!("[Scan] Starting scan for workspace: {}", workspace_id);
    
    // 0. Lock DB
    let db_guard = state.db.lock().await;
    let db = &*db_guard;
    
    // 1. Get Workspace
    let workspaces = db.get_workspaces()?;
    let workspace = workspaces.iter().find(|w| w.id == workspace_id)
        .ok_or("Workspace not found")?;
    
    let workspace_path = Path::new(&workspace.path);
    if !workspace_path.exists() {
        return Err(format!("Workspace path not found: {:?}", workspace_path));
    }
    
    // 2. Fetch all existing items from DB to map paths
    let mut filters = ItemFilters::default();
    filters.workspace_id = Some(workspace_id.clone());
    
    let db_items = db.get_items(&filters)?;
    
    // Map: Item ID -> Item
    let id_to_item: HashMap<String, Item> = db_items.into_iter()
        .map(|i| (i.id.clone(), i))
        .collect();
        
    // Map: Absolute Path -> Item ID (Best effort cache based on DB state)
    let mut path_to_id: HashMap<PathBuf, String> = HashMap::new();
    
    // Function to reconstruct path from DB hierarchy
    // NOTE: This is legacy/fallback logic. 
    // New logic will rely on _relativePath if available, but we keep this for robust mapping of moved items.
    fn get_path_for_item(
        item_id: &str, 
        items_map: &HashMap<String, Item>, 
        root_path: &Path
    ) -> Option<PathBuf> {
        let mut parts = Vec::new();
        let mut curr = item_id;
        let mut depth = 0;
        
        while let Some(item) = items_map.get(curr) {
            if depth > 50 { return None; } // Cycle protection
            depth += 1;
            
            // Check if _relativePath is stored in properties (Preferred)
            if let Some(rel_path) = item.properties.get("_relativePath").and_then(|v| v.as_str()) {
                // If we find a relative path, we can stop climbing and just join with root
                // However, verification is needed: does this relative path still match the hierarchy?
                // For now, let's stick to hierarchy reconstruction to find the ID of a path on disk
            }

            let name = item.title.clone().unwrap_or_default();
            if name.is_empty() { return None; }
            
            // Heuristic: If it's a file, assume disk name matches title + .json
            // If it's a folder, assume disk name matches title
            let fs_name = if item.item_type == ItemType::File && !name.ends_with(".json") {
                 format!("{}.json", name)
            } else {
                 name
            };
            
            parts.push(fs_name);
            
            if let Some(pid) = &item.parent_id {
                curr = pid;
            } else {
                break; // Reached item at root (parent_id is None)
            }
        }
        
        parts.reverse();
        let mut path = root_path.to_path_buf();
        for p in parts { path.push(p); }
        
        Some(path)
    }
    
    // Populate path map from DB items
    for (id, _) in &id_to_item {
        if let Some(p) = get_path_for_item(id, &id_to_item, workspace_path) {
            path_to_id.insert(p, id.clone());
        }
    }
    
    // 3. Scan Filesystem
    let mut visited_ids = HashSet::new();
    let mut dir_id_map: HashMap<PathBuf, Option<String>> = HashMap::new();
    
    // Start with root
    dir_id_map.insert(workspace_path.to_path_buf(), None);
    
    for entry in WalkDir::new(workspace_path).min_depth(1).into_iter().filter_map(|e| e.ok()) {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        
        // Skip hidden/system files
        if name.starts_with(".") && !name.starts_with(".folder-config") {
            continue;
        }
        if name == "node_modules" || name.ends_with(".tmp") {
            continue;
        }
        
        // Special Handling: .folder-config.json
        // We do NOT create an item for it. Instead, we mark the parent folder.
        if name == ".folder-config.json" {
             if let Some(parent) = path.parent() {
                 let parent_path_buf = parent.to_path_buf();
                 // We need the parent's ID. It should be in dir_id_map if we are traversing depth-first implied by WalkDir
                 // But WalkDir order isn't strictly parents-first in all cases? Actually it is top-down by default.
                 // So parent MUST have been processed.
                 
                 // However, we might need to look up the ID if we haven't processed the parent in this loop execution yet?
                 // No, top-down guarantees parent is visited.
                 // But we need to update the PARENT item in DB to set _hasFolderConfig = true
                 
                 // Get parent ID from our map
                 if let Some(Some(parent_id)) = dir_id_map.get(&parent_path_buf) {
                     // Update parent item in DB
                     if let Ok(Some(mut parent_item)) = db.get_item(parent_id) {
                         if let Some(obj) = parent_item.properties.as_object_mut() {
                             obj.insert("_hasFolderConfig".to_string(), serde_json::Value::Bool(true));
                             let _ = db.update_item(&parent_item);
                         }
                     }
                 }
             }
             continue; 
        }

        let parent_path = path.parent().unwrap_or(workspace_path);
        
        // Find parent ID in currect traversal context
        let parent_id = match dir_id_map.get(parent_path) {
             Some(pid) => pid.clone(),
             None => continue, // Parent was skipped or ignored
        };
        
        // Calculate Relative Path
        let relative_path = path.strip_prefix(workspace_path)
            .unwrap_or(path)
            .to_string_lossy()
            .replace("\\", "/"); // Normalize to forward slashes

        if entry.file_type().is_dir() {
            // === FOLDER ===
            // Try to match DB ID by path, otherwise generate new (folder moved/renamed logic)
            let folder_id = path_to_id.get(path).cloned().unwrap_or_else(|| Uuid::now_v7().to_string());
            
            // Get existing item to preserve properties if exists
            let mut properties = if let Some(existing) = id_to_item.get(&folder_id) {
                existing.properties.clone()
            } else {
                serde_json::json!({})
            };
            
            // Update _relativePath
            if let Some(obj) = properties.as_object_mut() {
                obj.insert("_relativePath".to_string(), serde_json::Value::String(relative_path.clone()));
            }

            let item = Item {
                id: folder_id.clone(),
                workspace_id: workspace_id.clone(),
                parent_id: parent_id.clone(),
                item_type: ItemType::Folder,
                title: Some(name.clone()),
                status: None,
                priority: None,
                due_date: None,
                properties,
                created_at: Utc::now().timestamp_millis(),
                updated_at: Utc::now().timestamp_millis(),
            };
            
            db.upsert_item(&item)?;
            visited_ids.insert(folder_id.clone());
            
            // Register this folder ID for its children
            dir_id_map.insert(path.to_path_buf(), Some(folder_id));
            
        } else if name.ends_with(".json") {
            // === FILE (.json) ===
            // Read content to get persistent ID
            let content = match fs::read_to_string(path) {
                Ok(c) => c,
                Err(_) => continue,
            };
            
            let json: serde_json::Value = match serde_json::from_str(&content) {
                Ok(j) => j,
                Err(_) => continue,
            };
            
            // Extract ID or generate new
            let file_id = json["id"].as_str().map(|s| s.to_string())
                .unwrap_or_else(|| Uuid::now_v7().to_string());
                
            let title = json["title"].as_str().unwrap_or(&name.replace(".json", "")).to_string();
            let status = json["status"].as_str().map(|s| s.to_string());
            let priority = json["priority"].as_i64().map(|n| n as i32);
            let due_date = json["dueDate"].as_i64();
            let created = json["createdAt"].as_i64().unwrap_or(Utc::now().timestamp_millis());
            let updated = json["updatedAt"].as_i64().unwrap_or(Utc::now().timestamp_millis());
            
            // Merge properties from JSON with our system properties
            let mut properties = json.clone();
            if let Some(obj) = properties.as_object_mut() {
                obj.insert("_relativePath".to_string(), serde_json::Value::String(relative_path.clone()));
            }

             let item = Item {
                id: file_id.clone(),
                workspace_id: workspace_id.clone(),
                parent_id: parent_id.clone(),
                item_type: ItemType::File,
                title: Some(title),
                status,
                priority,
                due_date,
                properties, 
                created_at: created,
                updated_at: updated,
            };
            
            db.upsert_item(&item)?;
            visited_ids.insert(file_id);
        }
    }
    
    // 4. Cleanup: Delete unvisited items (orphans in DB)
    for (id, _) in id_to_item {
        if !visited_ids.contains(&id) {
            println!("[Scan] Deleting orphaned item: {}", id);
            db.delete_item(&id)?;
        }
    }
    
    println!("[Scan] Complete for workspace {}", workspace_id);
    Ok(())
}
