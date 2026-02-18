import { invoke } from '@tauri-apps/api/core';

// Project Types
export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  description?: string;
  identifier: string;
  icon?: string;
  color?: string;
  created_at: number;
  updated_at: number;
}

export interface CreateProjectDto {
  workspace_id: string;
  name: string;
  slug: string;
  description?: string;
  identifier: string;
  icon?: string;
  color?: string;
}

// Project API
export async function getProjects(workspaceId: string): Promise<Project[]> {
  return await invoke<Project[]>('get_projects', { workspaceId });
}

export async function createProject(dto: CreateProjectDto): Promise<Project> {
  return await invoke<Project>('create_project', { dto });
}