import { invoke } from '@tauri-apps/api/core';

// Issue Types
export interface Issue {
  id: string;
  project_id: string;
  state_id: string;
  module_id?: string;
  cycle_id?: string;
  sequence_number: number;
  display_name: string;
  title: string;
  description?: string;
  priority: 'none' | 'low' | 'medium' | 'high' | 'urgent';
  assignee_id?: string;
  reporter_id: string;
  start_date?: number;
  due_date?: number;
  completed_at?: number;
  estimate?: number;
  created_at: number;
  updated_at: number;
}

export interface CreateIssueDto {
  project_id: string;
  title: string;
  description?: string;
  priority?: string;
  assignee_id?: string;
  module_id?: string;
  cycle_id?: string;
  state_id?: string; // Added state_id
  due_date?: number;
  estimate?: number;
}

export interface UpdateIssueDto {
  title?: string;
  description?: string;
  state_id?: string;
  priority?: string;
  assignee_id?: string;
  module_id?: string | null;
  cycle_id?: string;
  due_date?: number;
  estimate?: number;
}

// Issue API
export async function getIssues(projectId: string): Promise<Issue[]> {
  return await invoke<Issue[]>('get_issues', { projectId });
}

export async function getIssuesByState(stateId: string): Promise<Issue[]> {
  return await invoke<Issue[]>('get_issues_by_state', { stateId });
}

export async function createIssue(dto: CreateIssueDto, reporterId: string): Promise<Issue> {
  return await invoke<Issue>('create_issue', { dto, reporterId });
}

export async function updateIssue(issueId: string, dto: UpdateIssueDto): Promise<Issue> {
  return await invoke<Issue>('update_issue', { issueId, dto });
}

export async function updateIssueState(issueId: string, stateId: string, actorId: string): Promise<void> {
  return await invoke('update_issue_state', { issueId, stateId, actorId });
}

export async function deleteIssue(issueId: string): Promise<void> {
  return await invoke('delete_issue', { issueId });
}