import { useEffect, useState } from 'react';
import { ArrowLeft, LayoutGrid, Settings, Table, KanbanSquare } from 'lucide-react';
import type { Workspace, VallNotesConfig, FolderConfig } from '../../types';
import { readVallNotesConfig } from '../../services/vallnotes';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ProjectTable } from './ProjectTable';
import { ProjectKanban } from './ProjectKanban';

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
  onBack: () => void;
  onSelectNote: (relativePath: string) => void;
}

export function ProjectDashboard({
  workspace,
  folderPath,
  folderRelativePath,
  folderName,
  onBack,
  onSelectNote
}: ProjectDashboardProps) {
  const [folderConfig, setFolderConfigState] = useState<VallNotesConfig | null>(null);
  const [currentView, setCurrentView] = useState<'table' | 'kanban'>('table');
  
  // Cache do workspace store
  const folderConfigsCache = useWorkspaceStore((state) => state.folderConfigsCache);
  const setFolderConfig = useWorkspaceStore((state) => state.setFolderConfig);

  useEffect(() => {
    loadConfig();
  }, [folderPath, folderConfigsCache]);

  async function loadConfig() {
    try {
      // Primeiro verifica no cache
      const cachedConfig = folderConfigsCache[folderPath];
      if (cachedConfig !== undefined) {
        setFolderConfigState(cachedConfig);
        if (cachedConfig && cachedConfig.defaultView) {
          // Mapeia novo view type para legacy
          const viewMap: Record<string, 'table' | 'kanban'> = {
            'board': 'kanban',
            'table': 'table',
            'list': 'table',
          };
          setCurrentView(viewMap[cachedConfig.defaultView] || 'kanban');
        }
        return;
      }
      
      // Se não está no cache, lê do disco e salva no cache
      const config = await readVallNotesConfig(folderPath);
      setFolderConfigState(config);
      setFolderConfig(folderPath, config); // Salva no cache

      // Set initial view from config
      if (config && config.defaultView) {
        const viewMap: Record<string, 'table' | 'kanban'> = {
          'board': 'kanban',
          'table': 'table',
          'list': 'table',
        };
        setCurrentView(viewMap[config.defaultView] || 'kanban');
      }
    } catch (error) {
      console.error('Erro ao carregar config:', error);
    }
  }

  const handleViewChange = async (view: 'table' | 'kanban') => {
    setCurrentView(view);

    // Save preference to config (TODO: atualizar para VallNotesConfig)
    if (folderConfig) {
      try {
        const { updateVallNotesConfig } = await import('../../services/vallnotes');
        await updateVallNotesConfig(folderPath, {
          defaultView: view === 'table' ? 'table' : 'board',
        });
      } catch (error) {
        console.error('Erro ao salvar preferência de visualização:', error);
      }
    }
  };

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

        <div className="ml-auto flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => handleViewChange('table')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-sm rounded-md transition-all ${
                currentView === 'table'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Table size={14} />
              Tabela
            </button>
            <button
              onClick={() => handleViewChange('kanban')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-sm rounded-md transition-all ${
                currentView === 'kanban'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <KanbanSquare size={14} />
              Kanban
            </button>
          </div>

          {!folderConfig && (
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
            className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Configurações"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {currentView === 'table' ? (
          <ProjectTable
            workspace={workspace}
            folderPath={folderPath}
            folderRelativePath={folderRelativePath}
            onSelectNote={onSelectNote}
          />
        ) : folderConfig ? (
          <ProjectKanban
            workspace={workspace}
            folderPath={folderPath}
            folderRelativePath={folderRelativePath}
            folderConfig={convertToFolderConfig(folderConfig)!}
            onSelectNote={onSelectNote}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <KanbanSquare size={48} className="mb-4 opacity-30" />
            <p>Configure propriedades primeiro para usar a visualização Kanban</p>
          </div>
        )}
      </div>
    </div>
  );
}
