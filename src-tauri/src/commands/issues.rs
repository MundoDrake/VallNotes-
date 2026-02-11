use tauri::State;
use crate::AppState;
use crate::models::{Issue, IssueWithDetails, Priority};

#[tauri::command]
pub async fn create_issue(
    state: State<'_, AppState>,
    project_id: String,
    title: String,
    description_json: Option<String>,
    state_id: Option<String>,
    parent_id: Option<String>,
    priority: Option<String>,
    start_date: Option<i64>,
    due_date: Option<i64>,
    sort_order: Option<i32>,
) -> Result<Issue, String> {
    if title.trim().is_empty() {
        return Err("Issue title cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let sequence_id = db.increment_sequence(&project_id)?;

    let now = chrono::Utc::now().timestamp_millis();
    let issue = Issue {
        id: uuid::Uuid::now_v7().to_string(),
        project_id,
        state_id,
        parent_id,
        title,
        description_json,
        priority: Priority::from_str(&priority.unwrap_or_else(|| "none".to_string())),
        sequence_id,
        start_date,
        due_date,
        completed_at: None,
        sort_order: sort_order.unwrap_or(0),
        created_at: now,
        updated_at: now,
    };

    db.insert_issue(&issue)?;
    Ok(issue)
}

#[tauri::command]
pub async fn get_issue(
    state: State<'_, AppState>,
    issue_id: String,
) -> Result<Option<Issue>, String> {
    let db = state.db.lock().await;
    db.get_issue(&issue_id)
}

#[tauri::command]
pub async fn get_issue_details(
    state: State<'_, AppState>,
    issue_id: String,
) -> Result<Option<IssueWithDetails>, String> {
    let db = state.db.lock().await;
    db.get_issue_with_details(&issue_id)
}

#[tauri::command]
pub async fn get_project_issues(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_project_issues(&project_id)
}

#[tauri::command]
pub async fn get_issues_by_state(
    state: State<'_, AppState>,
    project_id: String,
    state_id: String,
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_issues_by_state(&project_id, &state_id)
}

#[tauri::command]
pub async fn get_sub_issues(
    state: State<'_, AppState>,
    parent_id: String,
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_sub_issues(&parent_id)
}

#[tauri::command]
pub async fn update_issue(
    state: State<'_, AppState>,
    issue_id: String,
    title: String,
    description_json: Option<String>,
    state_id: Option<String>,
    parent_id: Option<String>,
    priority: String,
    start_date: Option<i64>,
    due_date: Option<i64>,
    completed_at: Option<i64>,
    sort_order: i32,
) -> Result<Issue, String> {
    if title.trim().is_empty() {
        return Err("Issue title cannot be empty".to_string());
    }

    let db = state.db.lock().await;
    let existing = db.get_issue(&issue_id)?
        .ok_or_else(|| format!("Issue '{}' not found", issue_id))?;

    let now = chrono::Utc::now().timestamp_millis();
    let issue = Issue {
        id: existing.id,
        project_id: existing.project_id,
        state_id,
        parent_id,
        title,
        description_json,
        priority: Priority::from_str(&priority),
        sequence_id: existing.sequence_id,
        start_date,
        due_date,
        completed_at,
        sort_order,
        created_at: existing.created_at,
        updated_at: now,
    };

    db.update_issue(&issue)?;
    Ok(issue)
}

#[tauri::command]
pub async fn update_issue_state(
    state: State<'_, AppState>,
    issue_id: String,
    state_id: Option<String>,
) -> Result<Issue, String> {
    let db = state.db.lock().await;
    let mut issue = db.get_issue(&issue_id)?
        .ok_or_else(|| format!("Issue '{}' not found", issue_id))?;

    issue.state_id = state_id;
    issue.updated_at = chrono::Utc::now().timestamp_millis();

    db.update_issue(&issue)?;
    Ok(issue)
}

#[tauri::command]
pub async fn update_issue_priority(
    state: State<'_, AppState>,
    issue_id: String,
    priority: String,
) -> Result<Issue, String> {
    let db = state.db.lock().await;
    let mut issue = db.get_issue(&issue_id)?
        .ok_or_else(|| format!("Issue '{}' not found", issue_id))?;

    issue.priority = Priority::from_str(&priority);
    issue.updated_at = chrono::Utc::now().timestamp_millis();

    db.update_issue(&issue)?;
    Ok(issue)
}

#[tauri::command]
pub async fn delete_issue(
    state: State<'_, AppState>,
    issue_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_issue(&issue_id)
}

#[tauri::command]
pub async fn search_issues(
    state: State<'_, AppState>,
    project_id: String,
    query: String,
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.search_issues(&project_id, &query)
}

#[tauri::command]
pub async fn add_issue_label(
    state: State<'_, AppState>,
    issue_id: String,
    label_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.add_issue_label(&issue_id, &label_id)
}

#[tauri::command]
pub async fn remove_issue_label(
    state: State<'_, AppState>,
    issue_id: String,
    label_id: String,
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.remove_issue_label(&issue_id, &label_id)
}
