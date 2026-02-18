import { invoke } from '@tauri-apps/api/core';

export type ModuleStatus = 'planned' | 'in_progress' | 'completed';

export interface Module {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  order_index: number;
  color?: string;
  status: ModuleStatus;
  start_date?: number;
  end_date?: number;
  lead?: string;
  created_at: number;
  updated_at: number;
}

export interface ModuleStats {
  module_id: string;
  total_issues: number;
  completed_issues: number;
  completion_percentage: number;
  by_status: Record<string, number>;
}

export interface CreateModuleDto {
  project_id: string;
  name: string;
  description?: string;
  color?: string;
  start_date?: number;
  end_date?: number;
  lead?: string;
}

export interface UpdateModuleDto {
  name?: string;
  description?: string;
  order_index?: number;
  color?: string;
  start_date?: number;
  end_date?: number;
  lead?: string;
}

export async function getModules(projectId: string): Promise<Module[]> {
  return await invoke<Module[]>('get_modules', { projectId });
}

export async function createModule(dto: CreateModuleDto): Promise<Module> {
  return await invoke<Module>('create_module', { dto });
}

export async function updateModule(id: string, dto: UpdateModuleDto): Promise<void> {
  return await invoke('update_module', { id, dto });
}

export async function deleteModule(id: string): Promise<void> {
  return await invoke('delete_module', { id });
}

export async function getModuleStats(moduleId: string): Promise<ModuleStats> {
  return await invoke<ModuleStats>('get_module_stats', { moduleId });
}

export async function getModuleIssues(moduleId: string): Promise<any[]> {
  return await invoke<any[]>('get_module_issues', { moduleId });
}

export async function recalculateModuleStatus(moduleId: string): Promise<void> {
  return await invoke('recalculate_module_status', { moduleId });
}