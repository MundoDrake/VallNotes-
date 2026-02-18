import type { VallNotesConfig, VallNotesView, FilterGroup } from '../types';
import { readVallNotesConfig, writeVallNotesConfig } from './vallnotes';

/**
 * Gera ID único para view
 */
function generateViewId(): string {
  return `view_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Cria uma nova view para um project
 */
export async function createView(
  folderPath: string,
  viewData: Omit<VallNotesView, 'id'>
): Promise<VallNotesView> {
  const config = await readVallNotesConfig(folderPath);
  
  if (!config) {
    throw new Error('Configuração não encontrada');
  }
  
  if (config.type !== 'project') {
    throw new Error('Apenas projects podem ter views');
  }
  
  const newView: VallNotesView = {
    id: generateViewId(),
    ...viewData,
  };
  
  const updatedConfig: VallNotesConfig = {
    ...config,
    views: [...(config.views || []), newView],
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
  console.log('[views] View criada:', newView.name, 'em', folderPath);
  
  return newView;
}

/**
 * Atualiza uma view existente
 */
export async function updateView(
  folderPath: string,
  viewId: string,
  updates: Partial<Omit<VallNotesView, 'id'>>
): Promise<VallNotesView> {
  const config = await readVallNotesConfig(folderPath);
  
  if (!config || !config.views) {
    throw new Error('Configuração ou views não encontradas');
  }
  
  const viewIndex = config.views.findIndex(v => v.id === viewId);
  
  if (viewIndex === -1) {
    throw new Error('View não encontrada');
  }
  
  const updatedView: VallNotesView = {
    ...config.views[viewIndex],
    ...updates,
    id: viewId, // Garante que ID não mude
  };
  
  const updatedViews = [...config.views];
  updatedViews[viewIndex] = updatedView;
  
  const updatedConfig: VallNotesConfig = {
    ...config,
    views: updatedViews,
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
  console.log('[views] View atualizada:', updatedView.name);
  
  return updatedView;
}

/**
 * Deleta uma view
 */
export async function deleteView(
  folderPath: string,
  viewId: string
): Promise<void> {
  const config = await readVallNotesConfig(folderPath);
  
  if (!config || !config.views) {
    throw new Error('Configuração ou views não encontradas');
  }
  
  const updatedViews = config.views.filter(v => v.id !== viewId);
  
  if (updatedViews.length === config.views.length) {
    throw new Error('View não encontrada');
  }
  
  const updatedConfig: VallNotesConfig = {
    ...config,
    views: updatedViews,
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
  console.log('[views] View deletada:', viewId);
}

/**
 * Reordena views (drag & drop)
 */
export async function reorderViews(
  folderPath: string,
  viewIds: string[]
): Promise<void> {
  const config = await readVallNotesConfig(folderPath);
  
  if (!config || !config.views) {
    throw new Error('Configuração ou views não encontradas');
  }
  
  // Cria mapa de views por ID
  const viewsMap = new Map(config.views.map(v => [v.id, v]));
  
  // Reordena baseado na ordem dos IDs
  const reorderedViews = viewIds
    .map(id => viewsMap.get(id))
    .filter((v): v is VallNotesView => v !== undefined);
  
  const updatedConfig: VallNotesConfig = {
    ...config,
    views: reorderedViews,
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
  console.log('[views] Views reordenadas');
}

/**
 * Duplica uma view
 */
export async function duplicateView(
  folderPath: string,
  viewId: string
): Promise<VallNotesView> {
  const config = await readVallNotesConfig(folderPath);
  
  if (!config || !config.views) {
    throw new Error('Configuração ou views não encontradas');
  }
  
  const sourceView = config.views.find(v => v.id === viewId);
  
  if (!sourceView) {
    throw new Error('View não encontrada');
  }
  
  const duplicatedView: VallNotesView = {
    ...sourceView,
    id: generateViewId(),
    name: `${sourceView.name} (Copy)`,
  };
  
  const updatedConfig: VallNotesConfig = {
    ...config,
    views: [...config.views, duplicatedView],
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
  console.log('[views] View duplicada:', duplicatedView.name);
  
  return duplicatedView;
}

/**
 * Define view padrão
 */
export async function setDefaultView(
  folderPath: string,
  viewId: string
): Promise<void> {
  const config = await readVallNotesConfig(folderPath);
  
  if (!config || !config.views) {
    throw new Error('Configuração ou views não encontradas');
  }
  
  const view = config.views.find(v => v.id === viewId);
  
  if (!view) {
    throw new Error('View não encontrada');
  }
  
  const updatedConfig: VallNotesConfig = {
    ...config,
    defaultView: view.layout,
    updatedAt: new Date().toISOString(),
  };
  
  await writeVallNotesConfig(folderPath, updatedConfig);
  console.log('[views] View padrão definida:', view.name);
}

/**
 * Cria views padrão para um novo project
 */
export function createDefaultViews(): VallNotesView[] {
  return [
    {
      id: generateViewId(),
      name: 'Board',
      layout: 'board',
      groupBy: 'status',
    },
    {
      id: generateViewId(),
      name: 'Table',
      layout: 'table',
    },
    {
      id: generateViewId(),
      name: 'List',
      layout: 'list',
    },
  ];
}

/**
 * Atualiza filtros de uma view
 */
export async function updateViewFilters(
  folderPath: string,
  viewId: string,
  filters: FilterGroup
): Promise<void> {
  await updateView(folderPath, viewId, { filters });
}

/**
 * Atualiza ordenação de uma view
 */
export async function updateViewSort(
  folderPath: string,
  viewId: string,
  sortBy: string,
  sortDirection: 'asc' | 'desc'
): Promise<void> {
  await updateView(folderPath, viewId, { sortBy, sortDirection });
}

/**
 * Atualiza propriedades visíveis de uma view
 */
export async function updateViewVisibleProperties(
  folderPath: string,
  viewId: string,
  visibleProperties: string[]
): Promise<void> {
  await updateView(folderPath, viewId, { visibleProperties });
}
