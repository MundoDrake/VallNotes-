import { join } from '@tauri-apps/api/path';
import { exists, readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type { VallNotesConfig, VallNotesType, FolderConfig, VallNotesView } from '../types';

const VALLNOTES_FILENAME = '.vallnotes.json';
const LEGACY_CONFIG_FILENAME = '.folder-config.json';
const BACKUP_SUFFIX = '.backup.json';

/**
 * Lê a configuração VallNotes de uma pasta
 * Tenta .vallnotes.json primeiro, depois .folder-config.json (com migração)
 */
export async function readVallNotesConfig(folderPath: string): Promise<VallNotesConfig | null> {
  try {
    // Tenta ler .vallnotes.json primeiro
    const vallnotesPath = await join(folderPath, VALLNOTES_FILENAME);
    
    if (await exists(vallnotesPath)) {
      const content = await readTextFile(vallnotesPath);
      const config = JSON.parse(content) as VallNotesConfig;
      
      // Validação básica
      if (isValidVallNotesConfig(config)) {
        return config;
      }
      
      console.warn('[vallnotes] Config inválida em:', folderPath);
      return null;
    }
    
    // Se não achou, tenta migrar de .folder-config.json
    const legacyPath = await join(folderPath, LEGACY_CONFIG_FILENAME);
    
    if (await exists(legacyPath)) {
      console.log('[vallnotes] Migrando config legado em:', folderPath);
      return await migrateFromLegacy(folderPath);
    }
    
    // Nenhuma config encontrada - retorna null (pasta comum)
    return null;
    
  } catch (error) {
    console.error('[vallnotes] Erro ao ler config:', error);
    return null;
  }
}

/**
 * Escreve a configuração VallNotes em uma pasta
 */
export async function writeVallNotesConfig(
  folderPath: string,
  config: VallNotesConfig
): Promise<void> {
  try {
    const configPath = await join(folderPath, VALLNOTES_FILENAME);
    
    // Atualiza timestamps
    const configWithTimestamps: VallNotesConfig = {
      ...config,
      updatedAt: new Date().toISOString(),
      createdAt: config.createdAt || new Date().toISOString(),
    };
    
    await writeTextFile(configPath, JSON.stringify(configWithTimestamps, null, 2));
    console.log('[vallnotes] Config salvo em:', folderPath);
    
  } catch (error) {
    console.error('[vallnotes] Erro ao salvar config:', error);
    throw error;
  }
}

/**
 * Cria uma configuração padrão baseada no tipo
 */
export function createDefaultVallNotesConfig(
  type: VallNotesType,
  name: string
): VallNotesConfig {
  const baseConfig: VallNotesConfig = {
    version: '1.0',
    type,
    name,
    icon: getDefaultIconForType(type),
    defaultView: type === 'project' ? 'board' : 'explorer',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  if (type === 'project') {
    return {
      ...baseConfig,
      properties: getDefaultProperties(),
      views: getDefaultViews(),
    };
  }
  
  if (type === 'space') {
    return {
      ...baseConfig,
      children: {
        projects: [],
        folders: [],
      },
    };
  }
  
  // type === 'folder' - config mínima
  return baseConfig;
}

/**
 * Migra configuração legada (.folder-config.json) para novo formato
 */
async function migrateFromLegacy(folderPath: string): Promise<VallNotesConfig | null> {
  try {
    const legacyPath = await join(folderPath, LEGACY_CONFIG_FILENAME);
    const content = await readTextFile(legacyPath);
    const legacyConfig = JSON.parse(content) as FolderConfig;
    
    // Mapeia view type legado para novo
    const viewTypeMap: Record<string, 'board' | 'table' | 'list' | 'calendar' | 'explorer'> = {
      'kanban': 'board',
      'table': 'table',
      'list': 'list',
      'calendar': 'calendar'
    };
    const legacyView = legacyConfig.viewSettings?.defaultView || 'kanban';
    const newView = viewTypeMap[legacyView] || 'board';
    
    // Converte para novo formato (tipo 'project' por padrão)
    const migratedConfig: VallNotesConfig = {
      version: '1.0',
      type: 'project',
      name: folderPath.split(/[/\\]/).pop() || 'Project',
      icon: 'layout',
      defaultView: newView,
      properties: legacyConfig.properties?.map(p => ({
        id: p.id,
        name: p.name,
        type: p.type as any,
        options: p.options,
        defaultValue: p.defaultValue === null ? undefined : p.defaultValue,
      })) || getDefaultProperties(),
      views: [{
        id: 'default',
        name: 'Default',
        layout: newView,
      }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    // Salva novo formato
    await writeVallNotesConfig(folderPath, migratedConfig);
    
    // Cria backup do legado
    const backupPath = await join(folderPath, `${LEGACY_CONFIG_FILENAME}${BACKUP_SUFFIX}`);
    await writeTextFile(backupPath, content);
    
    console.log('[vallnotes] Migração concluída para:', folderPath);
    return migratedConfig;
    
  } catch (error) {
    console.error('[vallnotes] Erro na migração:', error);
    return null;
  }
}

/**
 * Verifica se uma config é válida
 */
function isValidVallNotesConfig(config: any): config is VallNotesConfig {
  return (
    config &&
    typeof config.version === 'string' &&
    ['folder', 'project', 'space'].includes(config.type) &&
    typeof config.name === 'string'
  );
}

/**
 * Retorna ícone padrão baseado no tipo
 */
function getDefaultIconForType(type: VallNotesType): string {
  switch (type) {
    case 'space':
      return 'box';
    case 'project':
      return 'layout';
    case 'folder':
    default:
      return 'folder';
  }
}

/**
 * Retorna propriedades padrão para projects
 */
function getDefaultProperties() {
  return [
    {
      id: 'status',
      name: 'Status',
      type: 'select' as const,
      options: [
        { value: 'backlog', label: 'Backlog', color: 'gray' },
        { value: 'todo', label: 'Todo', color: 'blue' },
        { value: 'in_progress', label: 'In Progress', color: 'yellow' },
        { value: 'done', label: 'Done', color: 'green' },
        { value: 'canceled', label: 'Canceled', color: 'red' },
      ],
      defaultValue: 'todo',
    },
    {
      id: 'priority',
      name: 'Priority',
      type: 'select' as const,
      options: [
        { value: 'low', label: 'Low', color: 'gray' },
        { value: 'medium', label: 'Medium', color: 'yellow' },
        { value: 'high', label: 'High', color: 'red' },
        { value: 'urgent', label: 'Urgent', color: 'purple' },
      ],
      defaultValue: 'medium',
    },
  ];
}

/**
 * Retorna views padrão para projects
 */
function getDefaultViews(): VallNotesView[] {
  return [
    {
      id: 'board',
      name: 'Board',
      layout: 'board',
      groupBy: 'status',
    },
    {
      id: 'table',
      name: 'Table',
      layout: 'table',
    },
    {
      id: 'list',
      name: 'List',
      layout: 'list',
    },
  ];
}

/**
 * Atualiza uma configuração existente
 */
export async function updateVallNotesConfig(
  folderPath: string,
  updates: Partial<VallNotesConfig>
): Promise<void> {
  const currentConfig = await readVallNotesConfig(folderPath);
  
  if (!currentConfig) {
    throw new Error('Configuração não encontrada');
  }
  
  const updatedConfig: VallNotesConfig = {
    ...currentConfig,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
}

/**
 * Verifica se uma pasta tem configuração VallNotes
 */
export async function hasVallNotesConfig(folderPath: string): Promise<boolean> {
  try {
    const vallnotesPath = await join(folderPath, VALLNOTES_FILENAME);
    const legacyPath = await join(folderPath, LEGACY_CONFIG_FILENAME);
    
    return (await exists(vallnotesPath)) || (await exists(legacyPath));
  } catch {
    return false;
  }
}

/**
 * Detecta o tipo de uma pasta (lê config ou assume 'folder')
 */
export async function detectFolderType(folderPath: string): Promise<VallNotesType> {
  const config = await readVallNotesConfig(folderPath);
  return config?.type || 'folder';
}

export { VALLNOTES_FILENAME, LEGACY_CONFIG_FILENAME };
