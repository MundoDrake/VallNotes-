use tauri::State;
use crate::AppState;
use crate::models::{Project, State as ProjectState, StateGroup};

#[tauri::command]
pub async fn create_project(
    state: State<'_, AppState>,
    workspace_id: String,
    name: String,
    description: Option<String>,
    icon: Option<String>,
    cover_color: Option<String>,
) -> Result<Project, String> {
    if name.trim().is_empty() {
        return Err("Project name cannot be empty".to_string());
    }

    let slug = name
        .to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() || c == '-' { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join("-");

    let now = chrono::Utc::now().timestamp_millis();
    let project_id = uuid::Uuid::now_v7().to_string();

    let project = Project {
        id: project_id.clone(),
        workspace_id,
        name,
        slug,
        description,
        icon,
        cover_color,
        sequence_counter: 0,
        created_at: now,
        updated_at: now,
    };

    let db = state.db.lock().await;
    db.insert_project(&project)?;

    // Create default states for the project
    let default_states = vec![
        ("Backlog",     StateGroup::Backlog,    "#a3a3a3", 0, false),
        ("Todo",        StateGroup::Unstarted,  "#3b82f6", 1, true),
        ("In Progress", StateGroup::Started,    "#eab308", 2, false),
        ("Done",        StateGroup::Completed,  "#22c55e", 3, false),
        ("Cancelled",   StateGroup::Cancelled,  "#ef4444", 4, false),
    ];

    for (name, group, color, order, is_default) in default_states {
        let s = ProjectState {
            id: uuid::Uuid::now_v7().to_string(),
            project_id: project_id.clone(),
            name: name.to_string(),
            color: color.to_string(),
            state_group: group,
            sort_order: order,
            is_default,
            created_at: now,
            updated_at: now,
        };
        db.insert_state(&s)?;
    }

    Ok(project)
}

#[tauri::command]
pub async fn get_project(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Option<Project>, String> {
    let db = state.db.lock().await;
    db.get_project(&project_id)
}

#[tauri::command]
pub async fn get_workspace_projects(
    state: State<'_, AppState>,
    workspace_id: String,
) -> Result<Vec<Project>, String> {
    let db = state.db.lock().await;
    db.get_workspace_projects(&workspace_id)
}

#[tauri::command]
pub async fn update_project(
    state: State<'_, AppState>,
    project_id: String,
    name: String,
    description: Option<String>,
    icon: Option<String>,
    cover_color: Option<String>,
) -> Result<Project, String> {
    if name.trim().is_empty() {
        return Err("Project name cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing = db.get_project(&project_id)?
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;

    let slug = name
        .to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() || c == '-' { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join("-");

    let now = chrono::Utc::now().timestamp_millis();
    let project = Project {
        id: existing.id,
        workspace_id: existing.workspace_id,
        name,
        slug,
        description,
        icon,
        cover_color,
        sequence_counter: existing.sequence_counter,
        created_at: existing.created_at,
        updated_at: now,
    };

    db.update_project(&project)?;
    Ok(project)
}

#[tauri::command]
pub async fn delete_project(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_project(&project_id)
}
