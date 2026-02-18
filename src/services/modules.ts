import type { VallNotesConfig, VallNotesModule } from '../types';
import { readVallNotesConfig, writeVallNotesConfig } from './vallnotes';

/**
 * Gera ID único para module
 */
function generateModuleId(): string {
  return `mod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Cria um novo module
 */
export async function createModule(
  folderPath: string,
  moduleData: Omit<VallNotesModule, 'id'>
): Promise<VallNotesModule> {
  const config = await readVallNotesConfig(folderPath);

  if (!config) {
    throw new Error('Configuração não encontrada');
  }

  if (config.type !== 'project') {
    throw new Error('Apenas projects podem ter modules');
  }

  const newModule: VallNotesModule = {
    id: generateModuleId(),
    ...moduleData,
  };

  const updatedConfig: VallNotesConfig = {
    ...config,
    modules: [...(config.modules || []), newModule],
    updatedAt: new Date().toISOString(),
  };

  await writeVallNotesConfig(folderPath, updatedConfig);

  return newModule;
}

/**
 * Atualiza um module existente
 */
export async function updateModule(
  folderPath: string,
  moduleId: string,
  updates: Partial<Omit<VallNotesModule, 'id'>>
): Promise<VallNotesModule> {
  const config = await readVallNotesConfig(folderPath);

  if (!config || !config.modules) {
    throw new Error('Configuração ou modules não encontrados');
  }

  const moduleIndex = config.modules.findIndex(m => m.id === moduleId);

  if (moduleIndex === -1) {
    throw new Error('Module não encontrado');
  }

  const updatedModule: VallNotesModule = {
    ...config.modules[moduleIndex],
    ...updates,
    id: moduleId,
  };

  const updatedModules = [...config.modules];
  updatedModules[moduleIndex] = updatedModule;

  const updatedConfig: VallNotesConfig = {
    ...config,
    modules: updatedModules,
    updatedAt: new Date().toISOString(),
  };

  await writeVallNotesConfig(folderPath, updatedConfig);

  return updatedModule;
}

/**
 * Deleta um module
 */
export async function deleteModule(
  folderPath: string,
  moduleId: string
): Promise<void> {
  const config = await readVallNotesConfig(folderPath);

  if (!config || !config.modules) {
    throw new Error('Configuração ou modules não encontrados');
  }

  const updatedModules = config.modules.filter(m => m.id !== moduleId);

  if (updatedModules.length === config.modules.length) {
    throw new Error('Module não encontrado');
  }

  const updatedConfig: VallNotesConfig = {
    ...config,
    modules: updatedModules,
    updatedAt: new Date().toISOString(),
  };

  await writeVallNotesConfig(folderPath, updatedConfig);
}

/**
 * Lista todos os modules de um project
 */
export async function listModules(
  folderPath: string
): Promise<VallNotesModule[]> {
  const config = await readVallNotesConfig(folderPath);
  return config?.modules || [];
}

/**
 * Atribui work items a um module
 * (atualiza o frontmatter dos arquivos .md)
 */
export async function assignWorkItemToModule(
  folderPath: string,
  workItemPath: string,
  moduleId: string | null
): Promise<void> {
  const { join } = await import('@tauri-apps/api/path');
  const { readTextFile, writeTextFile } = await import('@tauri-apps/plugin-fs');
  const { parseNoteContent, stringifyNoteContent } = await import('./frontmatter');

  const fullPath = await join(folderPath, workItemPath);
  const content = await readTextFile(fullPath);
  const { frontmatter, body } = parseNoteContent(content);

  if (moduleId) {
    const currentModules = frontmatter.modules || [];
    if (!currentModules.includes(moduleId)) {
      frontmatter.modules = [...currentModules, moduleId];
    }
  } else {
    frontmatter.modules = (frontmatter.modules || []).filter((id: string) => id !== moduleId);
  }

  frontmatter.updated = new Date().toISOString().split('T')[0];

  const newContent = stringifyNoteContent(frontmatter, body);
  await writeTextFile(fullPath, newContent);
}
