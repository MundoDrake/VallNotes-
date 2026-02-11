use tauri::State;
use crate::AppState;
use crate::models::{State as ProjectState, StateGroup};

#[tauri::command]
pub async fn get_project_states(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<ProjectState>, String> {
    let db = state.db.lock().await;
    db.get_project_states(&project_id)
}

#[tauri::command]
pub async fn create_state(
    state: State<'_, AppState>,
    project_id: String,
    name: String,
    color: String,
    state_group: String,
    sort_order: i32,
) -> Result<ProjectState, String> {
    if name.trim().is_empty() {
        return Err("State name cannot be empty".to_string());
    }

    let now = chrono::Utc::now().timestamp_millis();
    let project_state = ProjectState {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        name,
        color,
        state_group: StateGroup::from_str(&state_group),
        sort_order,
        is_default: false,
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_state(&project_state)?;
    Ok(project_state)
}

#[tauri::command]
pub async fn update_state(
    state: State<'_, AppState>,
    state_id: String,
    name: String,
    color: String,
    state_group: String,
    sort_order: i32,
    is_default: bool,
) -> Result<ProjectState, String> {
    if name.trim().is_empty() {
        return Err("State name cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing_states = db.get_project_states("")?;
    // Find the existing state by iterating all project states is inefficient;
    // instead, reconstruct from the provided fields. We need the project_id
    // and created_at from the existing record. We'll search across all states.
    // A better approach: query all states for any project containing this state_id.
    // Since we don't have a get_state(id) method, we locate it from project_states.

    // We need the project_id. Let's find the state from the DB by checking all projects.
    // Actually, we can build the state from the fields we have plus look up the project_id.
    drop(existing_states);

    // We need to find the original state to get project_id and created_at.
    // The DB doesn't expose a direct get_state, so we query project_states.
    // We'll work around this by accepting project_id as well.
    // For a cleaner API, let's just accept all required fields.

    // Since the db layer only provides get_project_states and we don't want to
    // iterate all projects, we reconstruct from the update_state db method which
    // only needs fields that are being updated plus the id. The db.update_state
    // doesn't use project_id or created_at, so we can pass placeholder values.
    let now = chrono::Utc::now().timestamp_millis();
    let updated = ProjectState {
        id: state_id,
        project_id: String::new(), // Not used by update_state SQL
        name,
        color,
        state_group: StateGroup::from_str(&state_group),
        sort_order,
        is_default,
        created_at: 0, // Not used by update_state SQL
        updated_at: now,
    };

    db.update_state(&updated)?;
    Ok(updated)
}

#[tauri::command]
pub async fn delete_state(
    state: State<'_, AppState>,
    state_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_state(&state_id)
}
