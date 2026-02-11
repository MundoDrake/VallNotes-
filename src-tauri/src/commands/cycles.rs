use tauri::State;
use crate::AppState;
use crate::models::{Cycle, CycleStatus, CycleWithMeta, Issue};

#[tauri::command]
pub async fn create_cycle(
    state: State<'_, AppState>,
    project_id: String,
    name: String,
    description: Option<String>,
    start_date: Option<i64>,
    end_date: Option<i64>,
    status: Option<String>,
    sort_order: Option<i32>,
) -> Result<Cycle, String> {
    if name.trim().is_empty() {
        return Err("Cycle name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let cycle = Cycle {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        name,
        description,
        start_date,
        end_date,
        status: CycleStatus::from_str(&status.unwrap_or_else(|| "draft".to_string())),
        sort_order: sort_order.unwrap_or(0),
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_cycle(&cycle)?;
    Ok(cycle)
}

#[tauri::command]
pub async fn get_project_cycles(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<Cycle>, String> {
    let db = state.db.lock().await;
    db.get_project_cycles(&project_id)
}

#[tauri::command]
pub async fn get_cycle_with_meta(
    state: State<'_, AppState>,
    cycle_id: String,
) -> Result<Option<CycleWithMeta>, String> {
    let db = state.db.lock().await;
    db.get_cycle_with_meta(&cycle_id)
}

#[tauri::command]
pub async fn update_cycle(
    state: State<'_, AppState>,
    cycle_id: String,
    name: String,
    description: Option<String>,
    start_date: Option<i64>,
    end_date: Option<i64>,
    status: String,
    sort_order: i32,
) -> Result<Cycle, String> {
    if name.trim().is_empty() {
        return Err("Cycle name cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing = db.get_cycle_with_meta(&cycle_id)?
        .ok_or_else(|| format!("Cycle '{}' not found", cycle_id))?;

    let now = chrono::Utc::now().timestamp_millis();
    let cycle = Cycle {
        id: existing.cycle.id,
        project_id: existing.cycle.project_id,
        name,
        description,
        start_date,
        end_date,
        status: CycleStatus::from_str(&status),
        sort_order,
        created_at: existing.cycle.created_at,
        updated_at: now,
    };

    db.update_cycle(&cycle)?;
    Ok(cycle)
}

#[tauri::command]
pub async fn delete_cycle(
    state: State<'_, AppState>,
    cycle_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_cycle(&cycle_id)
}

#[tauri::command]
pub async fn add_issue_to_cycle(
    state: State<'_, AppState>,
    cycle_id: String,
    issue_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.add_issue_to_cycle(&cycle_id, &issue_id)
}

#[tauri::command]
pub async fn remove_issue_from_cycle(
    state: State<'_, AppState>,
    cycle_id: String,
    issue_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.remove_issue_from_cycle(&cycle_id, &issue_id)
}

#[tauri::command]
pub async fn get_cycle_issues(
    state: State<'_, AppState>,
    cycle_id: String,
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_cycle_issues(&cycle_id)
}
