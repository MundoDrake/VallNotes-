import { join } from '@tauri-apps/api/path';
import { exists, readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type { FolderConfig, PropertyDefinition } from '../types';
import { readVallNotesConfig } from './vallnotes';

// ============================================
// DEPRECATED: Este arquivo está em transição para vallnotes.ts
// Mantido para backward compatibility
// ============================================

export const DEFAULT_FOLDER_CONFIG: FolderConfig = {
  version: "1.0",
  properties: [
    {
      id: "status",
      name: "Status",
      type: "select",
      options: [
        { value: "backlog", label: "Backlog", color: "gray", icon: "CircleDashed" },
        { value: "todo", label: "Todo", color: "blue", icon: "Circle" },
        { value: "in_progress", label: "In Progress", color: "yellow", icon: "CircleDot" },
        { value: "done", label: "Done", color: "green", icon: "CheckCircle2" },
        { value: "canceled", label: "Canceled", color: "red", icon: "XCircle" },
      ],
      defaultValue: "todo",
    },
    {
      id: "priority",
      name: "Priority",
      type: "select",
      options: [
        { value: "low", label: "Low", color: "gray" },
        { value: "medium", label: "Medium", color: "yellow" },
        { value: "high", label: "High", color: "red" },
      ],
      defaultValue: "medium",
    },
  ],
};

export async function readFolderConfig(folderPath: string): Promise<FolderConfig | null> {
  try {
    // Tenta ler usando novo sistema VallNotes (com migração automática)
    const vallnotes = await readVallNotesConfig(folderPath);
    
    if (vallnotes && vallnotes.type === 'project') {
      // Converte VallNotesConfig de volta para FolderConfig (compatibilidade)
      return {
        version: vallnotes.version,
        properties: (vallnotes.properties || []) as PropertyDefinition[],
        viewSettings: {
          defaultView: vallnotes.defaultView === 'board' ? 'kanban' : 
                      vallnotes.defaultView === 'table' ? 'table' : 'kanban',
        },
      };
    }
    
    // Fallback: tenta ler arquivo legado diretamente
    const configPath = await join(folderPath, '.folder-config.json');
    if (await exists(configPath)) {
      const content = await readTextFile(configPath);
      return JSON.parse(content) as FolderConfig;
    }
    
    return null;
  } catch (error) {
    console.error("[folderConfig] Erro ao ler config:", error);
    return null;
  }
}

export async function writeFolderConfig(
  folderPath: string, 
  config: FolderConfig
): Promise<void> {
  try {
    const configPath = await join(folderPath, '.folder-config.json');
    await writeTextFile(configPath, JSON.stringify(config, null, 2));
  } catch (error) {
    console.error("[folderConfig] Erro ao salvar config:", error);
    throw error;
  }
}

export async function createDefaultFolderConfig(folderPath: string): Promise<FolderConfig> {
  await writeFolderConfig(folderPath, DEFAULT_FOLDER_CONFIG);
  return DEFAULT_FOLDER_CONFIG;
}

export async function updateFolderConfig(
  folderPath: string,
  updates: Partial<FolderConfig>
): Promise<void> {
  try {
    const currentConfig = await readFolderConfig(folderPath);

    if (!currentConfig) {
      throw new Error('Configuração da pasta não encontrada');
    }

    const updatedConfig: FolderConfig = {
      ...currentConfig,
      ...updates,
      // Merge nested objects
      viewSettings: {
        ...currentConfig.viewSettings,
        ...updates.viewSettings,
      },
    };

    await writeFolderConfig(folderPath, updatedConfig);
  } catch (error) {
    console.error('[folderConfig] Erro ao atualizar config:', error);
    throw error;
  }
}

export function getPropertyDefinition(
  config: FolderConfig | null, 
  propertyId: string
): PropertyDefinition | undefined {
  if (!config) return undefined;
  return config.properties.find(p => p.id === propertyId);
}

export function getDefaultPropertyValue(
  definition: PropertyDefinition
): string | number | string[] | null {
  if (definition.defaultValue !== undefined) {
    return definition.defaultValue;
  }
  
  if (definition.type === 'select' && definition.options && definition.options.length > 0) {
    return definition.options[0].value;
  }
  
  if (definition.type === 'multi_select') {
    return [];
  }
  
  return null;
}
