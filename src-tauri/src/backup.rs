use chrono::Local;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupManifest {
    pub timestamp: String,
    pub version: String,
    pub db_backup_path: String,
    pub files_backup_path: String,
    pub workspace_paths: Vec<String>,
}

pub struct BackupManager {
    backup_dir: PathBuf,
}

impl BackupManager {
    pub fn new(app_data_dir: &Path) -> Self {
        let backup_dir = app_data_dir.join("backups");
        if let Err(e) = fs::create_dir_all(&backup_dir) {
            eprintln!("[Backup] Warning: Failed to create backup directory: {}", e);
        }

        Self { backup_dir }
    }

    pub fn create_backup(
        &self,
        db_path: &Path,
        workspace_paths: &[String],
    ) -> Result<BackupManifest, String> {
        let timestamp = Local::now().format("%Y%m%d_%H%M%S").to_string();
        let backup_folder = self.backup_dir.join(&timestamp);

        println!("[Backup] Creating backup at: {:?}", backup_folder);

        // Criar estrutura de backup
        fs::create_dir_all(&backup_folder)
            .map_err(|e| format!("Failed to create backup folder: {}", e))?;

        // Backup do SQLite (v3)
        let db_backup = backup_folder.join("notionmd_v3.db");
        if db_path.exists() {
            fs::copy(db_path, &db_backup)
                .map_err(|e| format!("Failed to backup database: {}", e))?;
            println!("[Backup] Database backed up: {:?}", db_backup);
        } else {
            println!("[Backup] Warning: Database file not found at {:?}", db_path);
        }

        // Backup dos arquivos JSON
        let files_backup = backup_folder.join("files");
        fs::create_dir_all(&files_backup)
            .map_err(|e| format!("Failed to create files backup folder: {}", e))?;

        for workspace_path in workspace_paths {
            self.backup_workspace_files(workspace_path, &files_backup)?;
        }

        // Criar manifesto
        let manifest = BackupManifest {
            timestamp: timestamp.clone(),
            version: env!("CARGO_PKG_VERSION").to_string(),
            db_backup_path: db_backup.to_string_lossy().to_string(),
            files_backup_path: files_backup.to_string_lossy().to_string(),
            workspace_paths: workspace_paths.to_vec(),
        };

        let manifest_path = backup_folder.join("manifest.json");
        let manifest_json = serde_json::to_string_pretty(&manifest)
            .map_err(|e| format!("Failed to serialize manifest: {}", e))?;
        fs::write(&manifest_path, manifest_json)
            .map_err(|e| format!("Failed to write manifest: {}", e))?;

        println!("[Backup] Manifest created: {:?}", manifest_path);
        println!("[Backup] Backup completed successfully!");

        Ok(manifest)
    }

    fn backup_workspace_files(
        &self,
        workspace_path: &str,
        backup_base: &Path,
    ) -> Result<(), String> {
        let workspace_name = Path::new(workspace_path)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("workspace");

        let workspace_backup = backup_base.join(workspace_name);
        fs::create_dir_all(&workspace_backup)
            .map_err(|e| format!("Failed to create workspace backup folder: {}", e))?;

        self.copy_json_files_recursive(Path::new(workspace_path), &workspace_backup)?;

        println!(
            "[Backup] Workspace backed up: {} -> {:?}",
            workspace_path, workspace_backup
        );

        Ok(())
    }

    fn copy_json_files_recursive(&self, src: &Path, dst: &Path) -> Result<(), String> {
        if !src.is_dir() {
            return Ok(());
        }

        for entry in fs::read_dir(src).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            let file_name = entry.file_name();

            // Ignorar diretórios ocultos
            if file_name.to_string_lossy().starts_with('.') {
                continue;
            }

            let dest_path = dst.join(&file_name);

            if path.is_dir() {
                fs::create_dir_all(&dest_path).map_err(|e| e.to_string())?;
                self.copy_json_files_recursive(&path, &dest_path)?;
            } else if path.extension().and_then(|s| s.to_str()) == Some("json") {
                fs::copy(&path, &dest_path)
                    .map_err(|e| format!("Failed to copy file {:?}: {}", path, e))?;
            }
        }

        Ok(())
    }

    pub fn restore_backup(&self, timestamp: &str) -> Result<(), String> {
        let backup_folder = self.backup_dir.join(timestamp);

        if !backup_folder.exists() {
            return Err(format!("Backup not found: {}", timestamp));
        }

        let manifest_path = backup_folder.join("manifest.json");
        let manifest: BackupManifest =
            serde_json::from_str(&fs::read_to_string(&manifest_path).map_err(|e| e.to_string())?)
                .map_err(|e| e.to_string())?;

        println!("[Restore] Restoring backup from: {}", timestamp);

        // Restaurar banco de dados
        let db_backup = Path::new(&manifest.db_backup_path);
        if db_backup.exists() {
            let app_data_dir = self.backup_dir.parent().ok_or("Invalid backup directory")?;
            let db_restore_path = app_data_dir.join("notionmd_v3.db");

            fs::copy(db_backup, &db_restore_path)
                .map_err(|e| format!("Failed to restore database: {}", e))?;
            println!("[Restore] Database restored to: {:?}", db_restore_path);
        }

        // Restaurar arquivos
        for (i, workspace_path) in manifest.workspace_paths.iter().enumerate() {
            let workspace_name = Path::new(workspace_path)
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("workspace");

            let workspace_backup = backup_folder.join("files").join(workspace_name);

            if workspace_backup.exists() {
                self.restore_workspace_files(&workspace_backup, workspace_path)?;
            }
        }

        println!("[Restore] Backup restored successfully!");

        Ok(())
    }

    fn restore_workspace_files(
        &self,
        backup_path: &Path,
        restore_path: &str,
    ) -> Result<(), String> {
        fs::create_dir_all(restore_path)
            .map_err(|e| format!("Failed to create restore directory: {}", e))?;

        self.copy_json_files_recursive(backup_path, Path::new(restore_path))?;

        println!(
            "[Restore] Workspace restored: {:?} -> {}",
            backup_path, restore_path
        );

        Ok(())
    }

    pub fn list_backups(&self) -> Result<Vec<BackupManifest>, String> {
        let mut backups: Vec<BackupManifest> = Vec::new();

        for entry in fs::read_dir(&self.backup_dir).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();

            if path.is_dir() {
                let manifest_path = path.join("manifest.json");
                if manifest_path.exists() {
                    if let Ok(content) = fs::read_to_string(&manifest_path) {
                        if let Ok(manifest) = serde_json::from_str(&content) {
                            backups.push(manifest);
                        }
                    }
                }
            }
        }

        // Ordenar por timestamp (mais recente primeiro)
        backups.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));

        Ok(backups)
    }

    pub fn delete_backup(&self, timestamp: &str) -> Result<(), String> {
        let backup_folder = self.backup_dir.join(timestamp);

        if !backup_folder.exists() {
            return Err(format!("Backup not found: {}", timestamp));
        }

        fs::remove_dir_all(&backup_folder)
            .map_err(|e| format!("Failed to delete backup: {}", e))?;

        println!("[Backup] Deleted backup: {}", timestamp);

        Ok(())
    }
}
