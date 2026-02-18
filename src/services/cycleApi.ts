import { invoke } from '@tauri-apps/api/core';

export interface Cycle {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  start_date?: number;
  end_date?: number;
  status: 'upcoming' | 'active' | 'completed';
  created_at: number;
  updated_at: number;
}

export interface CreateCycleDto {
  project_id: string;
  name: string;
  description?: string;
  start_date?: number;
  end_date?: number;
}

export interface UpdateCycleDto {
  name?: string;
  description?: string;
  start_date?: number;
  end_date?: number;
  status?: 'upcoming' | 'active' | 'completed';
}

export async function getCycles(projectId: string): Promise<Cycle[]> {
  return await invoke<Cycle[]>('get_cycles', { projectId });
}

export async function createCycle(dto: CreateCycleDto): Promise<Cycle> {
  return await invoke<Cycle>('create_cycle', { dto });
}

export async function updateCycle(id: string, dto: UpdateCycleDto): Promise<void> {
  return await invoke('update_cycle', { id, dto });
}

export async function deleteCycle(id: string): Promise<void> {
  return await invoke('delete_cycle', { id });
}