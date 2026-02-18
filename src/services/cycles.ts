import type { VallNotesConfig, VallNotesCycle } from '../types';
import { readVallNotesConfig, writeVallNotesConfig } from './vallnotes';

/**
 * Gera ID único para cycle
 */
function generateCycleId(): string {
  return `cyc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Cria um novo cycle (sprint)
 */
export async function createCycle(
  folderPath: string,
  cycleData: Omit<VallNotesCycle, 'id'>
): Promise<VallNotesCycle> {
  const config = await readVallNotesConfig(folderPath);

  if (!config) {
    throw new Error('Configuração não encontrada');
  }

  if (config.type !== 'project') {
    throw new Error('Apenas projects podem ter cycles');
  }

  const newCycle: VallNotesCycle = {
    id: generateCycleId(),
    ...cycleData,
  };

  const updatedConfig: VallNotesConfig = {
    ...config,
    cycles: [...(config.cycles || []), newCycle],
    updatedAt: new Date().toISOString(),
  };

  await writeVallNotesConfig(folderPath, updatedConfig);

  return newCycle;
}

/**
 * Atualiza um cycle existente
 */
export async function updateCycle(
  folderPath: string,
  cycleId: string,
  updates: Partial<Omit<VallNotesCycle, 'id'>>
): Promise<VallNotesCycle> {
  const config = await readVallNotesConfig(folderPath);

  if (!config || !config.cycles) {
    throw new Error('Configuração ou cycles não encontrados');
  }

  const cycleIndex = config.cycles.findIndex(c => c.id === cycleId);

  if (cycleIndex === -1) {
    throw new Error('Cycle não encontrado');
  }

  const updatedCycle: VallNotesCycle = {
    ...config.cycles[cycleIndex],
    ...updates,
    id: cycleId,
  };

  const updatedCycles = [...config.cycles];
  updatedCycles[cycleIndex] = updatedCycle;

  const updatedConfig: VallNotesConfig = {
    ...config,
    cycles: updatedCycles,
    updatedAt: new Date().toISOString(),
  };

  await writeVallNotesConfig(folderPath, updatedConfig);

  return updatedCycle;
}

/**
 * Deleta um cycle
 */
export async function deleteCycle(
  folderPath: string,
  cycleId: string
): Promise<void> {
  const config = await readVallNotesConfig(folderPath);

  if (!config || !config.cycles) {
    throw new Error('Configuração ou cycles não encontrados');
  }

  const updatedCycles = config.cycles.filter(c => c.id !== cycleId);

  if (updatedCycles.length === config.cycles.length) {
    throw new Error('Cycle não encontrado');
  }

  const updatedConfig: VallNotesConfig = {
    ...config,
    cycles: updatedCycles,
    updatedAt: new Date().toISOString(),
  };

  await writeVallNotesConfig(folderPath, updatedConfig);
}

/**
 * Lista todos os cycles de um project
 */
export async function listCycles(
  folderPath: string
): Promise<VallNotesCycle[]> {
  const config = await readVallNotesConfig(folderPath);
  return config?.cycles || [];
}

/**
 * Obtém o cycle ativo (baseado na data atual)
 */
export function getActiveCycle(cycles: VallNotesCycle[]): VallNotesCycle | null {
  const now = new Date().toISOString().split('T')[0];
  
  return cycles.find(cycle => {
    return cycle.startDate <= now && cycle.endDate >= now;
  }) || null;
}

/**
 * Obtém cycles por status
 */
export function getCyclesByStatus(
  cycles: VallNotesCycle[],
  status: VallNotesCycle['status']
): VallNotesCycle[] {
  return cycles.filter(cycle => cycle.status === status);
}

/**
 * Atribui work items a um cycle
 * (atualiza o frontmatter dos arquivos .md)
 */
export async function assignWorkItemToCycle(
  folderPath: string,
  workItemPath: string,
  cycleId: string | null
): Promise<void> {
  const { join } = await import('@tauri-apps/api/path');
  const { readTextFile, writeTextFile } = await import('@tauri-apps/plugin-fs');
  const { parseNoteContent, stringifyNoteContent } = await import('./frontmatter');

  const fullPath = await join(folderPath, workItemPath);
  const content = await readTextFile(fullPath);
  const { frontmatter, body } = parseNoteContent(content);

  if (cycleId) {
    frontmatter.cycle = cycleId;
  } else {
    delete frontmatter.cycle;
  }

  frontmatter.updated = new Date().toISOString().split('T')[0];

  const newContent = stringifyNoteContent(frontmatter, body);
  await writeTextFile(fullPath, newContent);
}
