import { useEffect, useState } from 'react';
import { ArrowLeft, LayoutGrid, Settings } from 'lucide-react';
import type { Workspace, VallNotesConfig, VallNotesView, FolderConfig } from '../../types';
import { readVallNotesConfig, writeVallNotesConfig } from '../../services/vallnotes';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ProjectTable } from './ProjectTable';
import { ProjectKanban } from './ProjectKanban';
import { ViewTabs } from './ViewTabs';
import { ViewModal } from './ViewModal';
import { ProjectSettingsModal } from './ProjectSettingsModal';
import { createView, updateView, deleteView, duplicateView } from '../../services/views';

// Helper para converter VallNotesConfig para FolderConfig (compatibilidade)
function convertToFolderConfig(vallConfig: VallNotesConfig | null): FolderConfig | null {
  if (!vallConfig) return null;

  return {
    version: vallConfig.version,
    properties: (vallConfig.properties || []).map(p => ({
      id: p.id,
      name: p.name,
      type: p.type as any,
      options: p.options,
      defaultValue: typeof p.defaultValue === 'boolean' ? String(p.defaultValue) : p.defaultValue,
    })),
    viewSettings: {
      defaultView: vallConfig.defaultView === 'table' ? 'table' : 'kanban',
    },
  };
}

interface ProjectDashboardProps {
  workspace: Workspace;
  folderPath: string;
  folderRelativePath: string;
  folderName: string;
  filters?: {
    modules?: string[];
    cycles?: string[];
  };
  onBack: () => void;
  onSelectNote: (relativePath: string) => void;
}

export function ProjectDashboard({
  workspace,
  folderPath,
  folderRelativePath,
  folderName,
  filters,
  onBack,
  onSelectNote
}: ProjectDashboardProps) {
  console.log('[ProjectDashboard] Renderizando:', { folderPath, folderRelativePath, folderName });
  
  const [folderConfig, setFolderConfigState] = useState<VallNotesConfig | null>(null);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingView, setEditingView] = useState<VallNotesView | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Cache do workspace store - usa apenas a config específica desta pasta
  const cachedConfig = useWorkspaceStore(
    (state) => state.folderConfigsCache[folderPath]
  );
  const setFolderConfig = useWorkspaceStore((state) => state.setFolderConfig);

  useEffect(() => {
    if (cachedConfig !== undefined) {
      // Se já tem no cache, usa diretamente
      setFolderConfigState(cachedConfig);
    } else {
      // Senão, carrega do disco
      loadConfig();
    }
  }, [folderPath, cachedConfig]);

  // Atualiza view ativa quando config muda
  useEffect(() => {
    if (folderConfig?.views && folderConfig.views.length > 0) {
      // Se não tem view ativa ou a ativa não existe mais, seleciona a primeira
      const viewExists = folderConfig.views.some(v => v.id === activeViewId);
      if (!activeViewId || !viewExists) {
        setActiveViewId(folderConfig.views[0].id);
      }
    }
  }, [folderConfig, activeViewId]);

  async function loadConfig() {
    try {
      // Lê do disco e salva no cache
      const config = await readVallNotesConfig(folderPath);
      setFolderConfigState(config);
      setFolderConfig(folderPath, config);
    } catch (error) {
      console.error('Erro ao carregar config:', error);
    }
  }

  const handleCreateView = async (viewData: Omit<VallNotesView, 'id'>) => {
    try {
      const newView = await createView(folderPath, viewData);
      await loadConfig();
      setActiveViewId(newView.id);
    } catch (error) {
      console.error('Erro ao criar view:', error);
    }
  };

  const handleEditView = async (viewData: Omit<VallNotesView, 'id'>) => {
    if (!editingView) return;
    try {
      await updateView(folderPath, editingView.id, viewData);
      await loadConfig();
    } catch (error) {
      console.error('Erro ao atualizar view:', error);
    }
  };

  const handleDuplicateView = async (viewId: string) => {
    try {
      await duplicateView(folderPath, viewId);
      await loadConfig();
    } catch (error) {
      console.error('Erro ao duplicar view:', error);
    }
  };

  const handleDeleteView = async (viewId: string) => {
    try {
      await deleteView(folderPath, viewId);
      await loadConfig();
    } catch (error) {
      console.error('Erro ao deletar view:', error);
    }
  };

  const handleSaveSettings = async (updates: Partial<VallNotesConfig>) => {
    if (!folderConfig) return;
    
    try {
      const updatedConfig = {
        ...folderConfig,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      
      await writeVallNotesConfig(folderPath, updatedConfig);
      await loadConfig();
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }
  };

  const activeView = folderConfig?.views?.find(v => v.id === activeViewId);
  
  console.log('[ProjectDashboard] Estado:', { 
    folderConfig: folderConfig ? 'presente' : 'null', 
    folderConfigType: folderConfig?.type,
    viewsCount: folderConfig?.views?.length || 0,
    activeViewId, 
    activeView: activeView ? 'presente' : 'null',
    hasProperties: !!folderConfig?.properties?.length
  });

  // Validação: só deve ser usado para projects
  if (folderConfig?.type !== 'project') {
    return (
      <div className="h-full flex items-center justify-center text-gray-400">
        <div className="text-center">
          <p className="text-lg mb-2">Tipo inválido</p>
          <p className="text-sm">Esta pasta não é um Project</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="h-14 flex items-center px-4 border-b border-gray-200 dark:border-gray-800">
        <button
          onClick={onBack}
          className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          title="Voltar"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="ml-3 flex items-center gap-2">
          <LayoutGrid size={20} className="text-blue-600" />
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            {folderName}
          </h1>
        </div>

        {/* View Tabs - Centro */}
        <div className="flex-1 flex justify-center px-4">
          {folderConfig?.views && (
            <ViewTabs
              views={folderConfig.views}
              activeViewId={activeViewId}
              onChangeView={setActiveViewId}
              onCreateView={() => {
                setEditingView(null);
                setIsModalOpen(true);
              }}
              onEditView={(view) => {
                setEditingView(view);
                setIsModalOpen(true);
              }}
              onDuplicateView={handleDuplicateView}
              onDeleteView={handleDeleteView}
              onReorderViews={() => {}}
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          {!folderConfig?.properties?.length && (
            <button
              onClick={async () => {
                const { createDefaultFolderConfig } = await import('../../services/folderConfig');
                await createDefaultFolderConfig(folderPath);
                await loadConfig();
              }}
              className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
            >
              Configurar Propriedades
            </button>
          )}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Configurações"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeView ? (
          activeView.layout === 'table' || activeView.layout === 'list' ? (
            <ProjectTable
              workspace={workspace}
              folderPath={folderPath}
              folderRelativePath={folderRelativePath}
              onSelectNote={onSelectNote}
              view={activeView}
              filters={filters}
            />
          ) : activeView.layout === 'board' ? (
            folderConfig ? (
              <ProjectKanban
                workspace={workspace}
                folderPath={folderPath}
                folderRelativePath={folderRelativePath}
                folderConfig={convertToFolderConfig(folderConfig)!}
                onSelectNote={onSelectNote}
                view={activeView}
                filters={filters}
              />
            ) : null
          ) : null
        ) : folderConfig?.properties?.length ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <LayoutGrid size={48} className="mb-4 opacity-30" />
            <p className="text-lg mb-2">Crie sua primeira view</p>
            <p className="text-sm">Clique no botão + para criar uma view</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <LayoutGrid size={48} className="mb-4 opacity-30" />
            <p>Configure propriedades primeiro para criar views</p>
          </div>
        )}
      </div>

      {/* View Modal */}
      <ViewModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingView(null);
        }}
        onSave={editingView ? handleEditView : handleCreateView}
        view={editingView}
        properties={folderConfig?.properties || []}
      />

      {/* Project Settings Modal */}
      {folderConfig && (
        <ProjectSettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          config={folderConfig}
          onSave={handleSaveSettings}
        />
      )}
    </div>
  );
}
