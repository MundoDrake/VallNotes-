import { invoke } from '@tauri-apps/api/core';

// State Types
export interface State {
  id: string;
  project_id: string;
  name: string;
  color: string;
  order_index: number;
  state_group: 'backlog' | 'unstarted' | 'started' | 'completed' | 'canceled';
  created_at: number;
}

// State API
export async function getStates(projectId: string): Promise<State[]> {
  return await invoke<State[]>('get_states', { projectId });
}