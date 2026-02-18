use tauri::State;
use crate::AppState;
use crate::models::*;
use crate::uuid::generate_id;

// ============================================
// PROJECT COMMANDS
// ============================================

#[tauri::command]
pub async fn create_project(
    dto: CreateProjectDto,
    state: State<'_, AppState>
) -> Result<Project, String> {
    let project = Project {
        id: generate_id(),
        workspace_id: dto.workspace_id,
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        identifier: dto.identifier.to_uppercase(),
        icon: dto.icon,
        color: dto.color,
        created_at: chrono::Utc::now().timestamp_millis(),
        updated_at: chrono::Utc::now().timestamp_millis(),
    };
    
    let db = state.db.lock().await;
    db.create_project(&project)?;
    
    Ok(project)
}

#[tauri::command]
pub async fn get_projects(
    workspace_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Project>, String> {
    let db = state.db.lock().await;
    db.get_projects(&workspace_id)
}

// ============================================
// STATE COMMANDS
// ============================================

#[tauri::command]
pub async fn get_states(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<crate::models::State>, String> {
    let db = state.db.lock().await;
    db.get_states(&project_id)
}

// ============================================
// ISSUE COMMANDS
// ============================================

#[tauri::command]
pub async fn create_issue(
    dto: CreateIssueDto,
    reporter_id: String,
    state: State<'_, AppState>
) -> Result<Issue, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};
    
    let mut db = state.db.lock().await;
    
    // Gerar ID sequencial (WI-42)
    let work_item_id = db.generate_work_item_id(&dto.project_id)?;
    
    // Extrair número da sequência para compatibilidade
    let sequence_number = crate::ids::EntityPrefix::WorkItem
        .extract_number(&work_item_id)
        .unwrap_or(0) as i64;
    
    // Get proper state_id (from DTO or default to first state)
    let state_id = if let Some(ref s_id) = dto.state_id {
        s_id.clone()
    } else {
        let states = db.get_states(&dto.project_id)?;
        states.first()
            .map(|s| s.id.clone())
            .ok_or("No states found for project")?
    };
    
    let now = chrono::Utc::now().timestamp_millis();
    
    let issue = Issue {
        id: work_item_id.clone(),
        project_id: dto.project_id,
        state_id: state_id.clone(),
        module_id: dto.module_id,
        cycle_id: dto.cycle_id,
        epic_id: dto.epic_id,        // Usar do DTO
        parent_id: dto.parent_id,    // Usar do DTO
        sequence_number,
        display_name: work_item_id.clone(), // ID = display_name
        title: dto.title,
        description: dto.description,
        priority: dto.priority.unwrap_or_else(|| "none".to_string()),
        assignee_id: dto.assignee_id,
        reporter_id: reporter_id.clone(),
        start_date: dto.due_date,
        due_date: dto.due_date,
        completed_at: None,
        estimate: dto.estimate,
        created_at: now,
        updated_at: now,
    };
    
    db.create_issue(&issue)?;
    
    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn().expect("Database not initialized"),
        event_types::CREATED,
        entity_types::WORK_ITEM,
        &work_item_id,
        None,
        Some(&state_id),
        Some(&reporter_id),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;
    
    Ok(issue)
}

#[tauri::command]
pub async fn get_issues(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_issues(&project_id)
}

#[tauri::command]
pub async fn get_issues_by_state(
    state_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_issues_by_state(&state_id)
}

#[tauri::command]
pub async fn update_issue(
    issue_id: String,
    dto: UpdateIssueDto,
    state: State<'_, AppState>
) -> Result<Issue, String> {
    let db = state.db.lock().await;
    
    // Get current issue
    let issues = db.get_issues_by_state(&issue_id)?;
    let mut issue = issues.into_iter()
        .find(|i| i.id == issue_id)
        .ok_or("Issue not found")?;
    
    // Update fields
    if let Some(title) = dto.title {
        issue.title = title;
    }
    if let Some(description) = dto.description {
        issue.description = Some(description);
    }
    if let Some(state_id) = dto.state_id {
        issue.state_id = state_id;
    }
    if let Some(priority) = dto.priority {
        issue.priority = priority;
    }
    if let Some(assignee_id) = dto.assignee_id {
        issue.assignee_id = Some(assignee_id);
    }
    if let Some(module_id) = dto.module_id {
        issue.module_id = Some(module_id);
    }
    if let Some(cycle_id) = dto.cycle_id {
        issue.cycle_id = Some(cycle_id);
    }
    if let Some(due_date) = dto.due_date {
        issue.due_date = Some(due_date);
    }
    if let Some(estimate) = dto.estimate {
        issue.estimate = Some(estimate);
    }
    
    issue.updated_at = chrono::Utc::now().timestamp_millis();
    
    db.update_issue(&issue)?;
    
    Ok(issue)
}

#[tauri::command]
pub async fn update_issue_state(
    issue_id: String,
    state_id: String,
    actor_id: String,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_issue_state(&issue_id, &state_id, &actor_id)
}

#[tauri::command]
pub async fn delete_issue(
    issue_id: String,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_issue(&issue_id, actor_id.as_deref())
}

// ============================================
// ACTIVITY COMMANDS
// ============================================

#[tauri::command]
pub async fn get_activities(
    issue_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Activity>, String> {
    let db = state.db.lock().await;
    db.get_activities(&issue_id)
}

// ============================================
// MODULE COMMANDS
// ============================================

#[tauri::command]
pub async fn get_modules(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Module>, String> {
    let db = state.db.lock().await;
    db.get_modules(&project_id)
}

#[tauri::command]
pub async fn create_module(
    dto: CreateModuleDto,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<Module, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};
    
    let mut db = state.db.lock().await;
    
    // Gerar ID sequencial (MOD-5)
    let module_id = db.generate_module_id(&dto.project_id)?;
    
    let now = chrono::Utc::now().timestamp_millis();
    
    let module = Module {
        id: module_id.clone(),
        project_id: dto.project_id.clone(),
        name: dto.name,
        description: dto.description,
        order_index: 0,
        color: dto.color,
        status: "planned".to_string(),
        start_date: dto.start_date,
        end_date: dto.end_date,
        lead: dto.lead,
        created_at: now,
        updated_at: now,
    };
    
    db.create_module(&module)?;
    
    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn()?,
        event_types::CREATED,
        entity_types::MODULE,
        &module_id,
        None,
        Some("planned"),
        actor_id.as_deref(),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;
    
    Ok(module)
}

#[tauri::command]
pub async fn update_module(
    id: String,
    dto: UpdateModuleDto,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_module(&id, &dto)
}

#[tauri::command]
pub async fn delete_module(
    id: String,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_module(&id, actor_id.as_deref())
}

#[tauri::command]
pub async fn get_module_stats(
    module_id: String,
    state: State<'_, AppState>
) -> Result<ModuleStats, String> {
    let db = state.db.lock().await;
    db.get_module_stats(&module_id)
}

#[tauri::command]
pub async fn get_module_issues(
    module_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_issues_by_module(&module_id)
}

#[tauri::command]
pub async fn recalculate_module_status(
    module_id: String,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.recalculate_module_status(&module_id)
}

// ============================================
// CYCLE COMMANDS
// ============================================

#[tauri::command]
pub async fn get_cycles(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Cycle>, String> {
    let db = state.db.lock().await;
    db.get_cycles(&project_id)
}

#[tauri::command]
pub async fn create_cycle(
    dto: CreateCycleDto,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<Cycle, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};
    
    let mut db = state.db.lock().await;
    
    // Gerar ID sequencial (CYC-3)
    let cycle_id = db.generate_cycle_id(&dto.project_id)?;
    
    let now = chrono::Utc::now().timestamp_millis();
    
    let cycle = Cycle {
        id: cycle_id.clone(),
        project_id: dto.project_id.clone(),
        name: dto.name,
        description: dto.description,
        start_date: dto.start_date,
        end_date: dto.end_date,
        status: "upcoming".to_string(),
        created_at: now,
        updated_at: now,
    };
    
    db.create_cycle(&cycle)?;
    
    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn()?,
        event_types::CREATED,
        entity_types::CYCLE,
        &cycle_id,
        None,
        Some("upcoming"),
        actor_id.as_deref(),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;
    
    Ok(cycle)
}

#[tauri::command]
pub async fn update_cycle(
    id: String,
    dto: UpdateCycleDto,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_cycle(&id, &dto)
}

#[tauri::command]
pub async fn delete_cycle(
    id: String,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_cycle(&id, actor_id.as_deref())
}

// ============================================
// EPIC COMMANDS
// ============================================

#[tauri::command]
pub async fn get_epics(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<crate::models::Epic>, String> {
    let db = state.db.lock().await;
    db.get_epics(&project_id)
}

#[tauri::command]
pub async fn create_epic(
    dto: CreateEpicDto,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<crate::models::Epic, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};
    
    let mut db = state.db.lock().await;
    
    // Gerar ID sequencial (EPIC-1)
    let epic_id = db.generate_epic_id(&dto.project_id)?;
    
    let now = chrono::Utc::now().timestamp_millis();
    
    let epic = crate::models::Epic {
        id: epic_id.clone(),
        project_id: dto.project_id,
        title: dto.title,
        description: dto.description,
        state: "backlog".to_string(),
        start_date: dto.start_date,
        end_date: dto.end_date,
        created_at: now,
        updated_at: now,
    };
    
    db.create_epic(&epic)?;
    
    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn()?,
        event_types::CREATED,
        entity_types::EPIC,
        &epic_id,
        None,
        Some("backlog"),
        actor_id.as_deref(),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;
    
    Ok(epic)
}

#[tauri::command]
pub async fn update_epic(
    id: String,
    dto: UpdateEpicDto,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_epic(&id, &dto)
}

#[tauri::command]
pub async fn delete_epic(
    id: String,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_epic(&id, actor_id.as_deref())
}

#[tauri::command]
pub async fn get_issues_by_epic(
    epic_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_issues_by_epic(&epic_id)
}

#[tauri::command]
pub async fn move_issue_to_epic(
    issue_id: String,
    epic_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.move_issue_to_epic(&issue_id, epic_id.as_deref())
}

// ============================================
// HIERARCHY COMMANDS (Sub-Work Items)
// ============================================

#[tauri::command]
pub async fn create_sub_issue(
    dto: CreateSubIssueDto,
    reporter_id: String,
    state: State<'_, AppState>
) -> Result<Issue, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};
    use crate::ids::EntityPrefix;
    
    let mut db = state.db.lock().await;
    
    // Buscar o projeto do parent
    let parent_issues = db.get_issues_by_state(&dto.parent_id)?;
    let project_id = parent_issues.first()
        .map(|i| i.project_id.clone())
        .ok_or("Parent issue not found")?;
    
    // Gerar ID sequencial (WI-43)
    let work_item_id = db.generate_work_item_id(&project_id)?;
    
    // Get default state
    let states = db.get_states(&project_id)?;
    let default_state_id = states.first()
        .map(|s| s.id.clone())
        .ok_or("No states found for project")?;
    
    let now = chrono::Utc::now().timestamp_millis();
    let sequence_number = EntityPrefix::WorkItem
        .extract_number(&work_item_id)
        .unwrap_or(0) as i64;
    
    let issue = Issue {
        id: work_item_id.clone(),
        project_id,
        state_id: default_state_id.clone(),
        module_id: None,
        cycle_id: None,
        epic_id: None,
        parent_id: Some(dto.parent_id.clone()),  // Vincula ao parent
        sequence_number,
        display_name: work_item_id.clone(),
        title: dto.title,
        description: dto.description,
        priority: dto.priority.unwrap_or_else(|| "none".to_string()),
        assignee_id: dto.assignee_id,
        reporter_id: reporter_id.clone(),
        start_date: None,
        due_date: None,
        completed_at: None,
        estimate: None,
        created_at: now,
        updated_at: now,
    };
    
    db.create_issue(&issue)?;
    
    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn()?,
        event_types::CREATED,
        entity_types::WORK_ITEM,
        &work_item_id,
        None,
        Some(&default_state_id),
        Some(&reporter_id),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;
    
    Ok(issue)
}

#[tauri::command]
pub async fn get_sub_issues(
    parent_id: String,
    state: State<'_, AppState>
) -> Result<Vec<Issue>, String> {
    let db = state.db.lock().await;
    db.get_sub_issues(&parent_id)
}

// ============================================
// ISSUE RELATIONS COMMANDS
// ============================================

#[tauri::command]
pub async fn create_issue_relation(
    dto: CreateIssueRelationDto,
    state: State<'_, AppState>
) -> Result<crate::models::IssueRelation, String> {
    let db = state.db.lock().await;
    
    let relation = crate::models::IssueRelation {
        id: generate_id(),
        source_id: dto.source_id,
        target_id: dto.target_id,
        relation_type: dto.relation_type,
        created_at: chrono::Utc::now().timestamp_millis(),
    };
    
    db.create_issue_relation(&relation)?;
    
    Ok(relation)
}

#[tauri::command]
pub async fn delete_issue_relation(
    relation_id: String,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_issue_relation(&relation_id)
}

#[tauri::command]
pub async fn get_issue_relations(
    issue_id: String,
    state: State<'_, AppState>
) -> Result<Vec<crate::models::IssueRelation>, String> {
    let db = state.db.lock().await;
    db.get_issue_relations(&issue_id)
}

// ============================================
// VIEW COMMANDS (Visualizações/Filtros)
// ============================================

#[tauri::command]
pub async fn get_views(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<crate::models::View>, String> {
    let db = state.db.lock().await;
    db.get_views(&project_id)
}

#[tauri::command]
pub async fn create_view(
    dto: crate::models::CreateViewDto,
    created_by: String,
    state: State<'_, AppState>
) -> Result<crate::models::View, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};

    let mut db = state.db.lock().await;

    // Gerar ID sequencial (VW-1)
    let view_id = db.generate_view_id(&dto.project_id)?;

    let now = chrono::Utc::now().timestamp_millis();

    let view = crate::models::View {
        id: view_id.clone(),
        project_id: dto.project_id,
        name: dto.name,
        description: dto.description,
        view_type: dto.view_type,
        layout: dto.layout,
        filters: dto.filters.unwrap_or_else(|| "{}".to_string()),
        group_by: dto.group_by,
        sub_group_by: dto.sub_group_by,
        sort_by: dto.sort_by,
        sort_direction: dto.sort_direction.unwrap_or_else(|| "asc".to_string()),
        is_favorite: false,
        created_by: created_by.clone(),
        created_at: now,
        updated_at: now,
    };

    db.create_view(&view)?;

    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn()?,
        event_types::CREATED,
        entity_types::VIEW,
        &view_id,
        None,
        Some("created"),
        Some(&created_by),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;

    Ok(view)
}

#[tauri::command]
pub async fn update_view(
    id: String,
    dto: crate::models::UpdateViewDto,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_view(&id, &dto)
}

#[tauri::command]
pub async fn delete_view(
    id: String,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_view(&id, actor_id.as_deref())
}

// ============================================
// PAGE COMMANDS (Documentação)
// ============================================

#[tauri::command]
pub async fn get_pages(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Vec<crate::models::Page>, String> {
    let db = state.db.lock().await;
    db.get_pages(&project_id)
}

#[tauri::command]
pub async fn get_page_children(
    parent_id: String,
    state: State<'_, AppState>
) -> Result<Vec<crate::models::Page>, String> {
    let db = state.db.lock().await;
    db.get_page_children(&parent_id)
}

#[tauri::command]
pub async fn create_page(
    dto: crate::models::CreatePageDto,
    created_by: String,
    state: State<'_, AppState>
) -> Result<crate::models::Page, String> {
    use crate::audit::{AuditLogger, event_types, entity_types};

    let mut db = state.db.lock().await;

    // Gerar ID sequencial (PG-1)
    let page_id = db.generate_page_id(&dto.project_id)?;

    let now = chrono::Utc::now().timestamp_millis();

    let page = crate::models::Page {
        id: page_id.clone(),
        project_id: dto.project_id,
        parent_id: dto.parent_id,
        title: dto.title,
        content: dto.content.unwrap_or_else(|| "{}".to_string()),
        page_type: dto.page_type,
        visibility: dto.visibility.unwrap_or_else(|| "public".to_string()),
        mentions: "[]".to_string(),
        created_by: created_by.clone(),
        created_at: now,
        updated_at: now,
    };

    db.create_page(&page)?;

    // Log de auditoria
    let audit = AuditLogger::new();
    audit.log_event(
        db.conn()?,
        event_types::CREATED,
        entity_types::PAGE,
        &page_id,
        None,
        Some("created"),
        Some(&created_by),
        None,
    ).map_err(|e| format!("Failed to log audit event: {}", e))?;

    Ok(page)
}

#[tauri::command]
pub async fn update_page(
    id: String,
    dto: crate::models::UpdatePageDto,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.update_page(&id, &dto)
}

#[tauri::command]
pub async fn delete_page(
    id: String,
    actor_id: Option<String>,
    state: State<'_, AppState>
) -> Result<(), String> {
    let db = state.db.lock().await;
    db.delete_page(&id, actor_id.as_deref())
}

// ============================================
// CYCLE ADVANCED COMMANDS
// ============================================

#[tauri::command]
pub async fn get_active_cycle(
    project_id: String,
    state: State<'_, AppState>
) -> Result<Option<crate::models::Cycle>, String> {
    let mut db = state.db.lock().await;
    // Atualiza status antes de buscar
    db.update_cycles_status(&project_id)?;
    db.get_active_cycle(&project_id)
}

#[tauri::command]
pub async fn get_cycle_stats(
    cycle_id: String,
    state: State<'_, AppState>
) -> Result<crate::models::CycleStats, String> {
    let db = state.db.lock().await;
    db.get_cycle_stats(&cycle_id)
}

#[tauri::command]
pub async fn update_cycles_status(
    project_id: String,
    state: State<'_, AppState>
) -> Result<(), String> {
    let mut db = state.db.lock().await;
    db.update_cycles_status(&project_id)
}

#[tauri::command]
pub async fn move_pending_to_next_cycle(
    from_cycle_id: String,
    to_cycle_id: String,
    state: State<'_, AppState>
) -> Result<usize, String> {
    let db = state.db.lock().await;
    db.move_pending_to_next_cycle(&from_cycle_id, &to_cycle_id)
}

// ============================================
// MODULE ADVANCED COMMANDS
// ============================================

#[tauri::command]
pub async fn get_module_progress(
    module_id: String,
    state: State<'_, AppState>
) -> Result<crate::models::ModuleProgress, String> {
    let db = state.db.lock().await;
    db.get_module_progress(&module_id)
}

#[tauri::command]
pub async fn auto_update_module_status(
    module_id: String,
    state: State<'_, AppState>
) -> Result<String, String> {
    let mut db = state.db.lock().await;
    db.auto_update_module_status(&module_id)
}