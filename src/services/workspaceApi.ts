import { invoke } from '@tauri-apps/api/core';

// Workspace Types
export interface Workspace {
  id: string;
  name: string;
  slug: string;
  created_at: number;
  updated_at: number;
}

export interface CreateWorkspaceDto {
  name: string;
  slug: string;
}

// Workspace API
export async function getWorkspaces(): Promise<Workspace[]> {
  return await invoke<Workspace[]>('get_workspaces');
}

export async function createWorkspace(dto: CreateWorkspaceDto): Promise<Workspace> {
  return await invoke<Workspace>('create_workspace', { dto });
}