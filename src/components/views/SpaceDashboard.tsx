import { useEffect, useState, useMemo } from 'react';
import { ArrowLeft, Box, LayoutGrid, Filter, Search, ChevronRight } from 'lucide-react';
import type { Workspace, VallNotesConfig } from '../../types';
import { readVallNotesConfig } from '../../services/vallnotes';
import { useWorkspaceStore } from '../../stores/workspaceStore';

interface SpaceDashboardProps {
  workspace: Workspace;
  folderPath: string;
  folderRelativePath: string;
  folderName: string;
  onBack: () => void;
  onSelectProject: (projectPath: string) => void;
}

interface ProjectInfo {
  path: string;
  name: string;
  config: VallNotesConfig;
  stats: {
    total: number;
    byStatus: Record<string, number>;
  };
}

export function SpaceDashboard({
  workspace: _workspace,
  folderPath,
  folderRelativePath,
  folderName,
  onBack,
  onSelectProject,
}: SpaceDashboardProps) {
  const [spaceConfig, setSpaceConfig] = useState<VallNotesConfig | null>(null);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Log para debug - remove quando implementar filtros
  console.log('[SpaceDashboard] Space config:', spaceConfig?.name, 'Valid:', spaceConfig?.type === 'space');

  // Cache do workspace store
  const folderConfigsCache = useWorkspaceStore((state) => state.folderConfigsCache);
  const setFolderConfig = useWorkspaceStore((state) => state.setFolderConfig);

  useEffect(() => {
    loadSpaceConfig();
  }, [folderPath, folderConfigsCache]);

  async function loadSpaceConfig() {
    try {
      setIsLoading(true);
      
      // Verifica no cache primeiro
      let config = folderConfigsCache[folderPath];
      
      if (!config) {
        config = await readVallNotesConfig(folderPath);
        if (config) {
          setFolderConfig(folderPath, config);
        }
      }
      
      setSpaceConfig(config);
      
      // Se é um space, carrega projects filhos
      if (config?.type === 'space' && config.children) {
        await loadChildProjects(config.children.projects);
      }
    } catch (error) {
      console.error('[SpaceDashboard] Erro ao carregar config:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadChildProjects(projectPaths: string[]) {
    const loadedProjects: ProjectInfo[] = [];
    
    for (const projectPath of projectPaths) {
      try {
        const fullPath = `${folderPath}/${projectPath}`;
        let projectConfig = folderConfigsCache[fullPath];
        
        if (!projectConfig) {
          projectConfig = await readVallNotesConfig(fullPath);
          if (projectConfig) {
            setFolderConfig(fullPath, projectConfig);
          }
        }
        
        if (projectConfig && projectConfig.type === 'project') {
          // Aqui idealmente carregaríamos as estatísticas reais
          // Por simplicidade, vamos usar dados mockados ou carregar do filesystem
          loadedProjects.push({
            path: projectPath,
            name: projectConfig.name || projectPath,
            config: projectConfig,
            stats: {
              total: 0, // Seria carregado do filesystem
              byStatus: {},
            },
          });
        }
      } catch (error) {
        console.error(`[SpaceDashboard] Erro ao carregar project ${projectPath}:`, error);
      }
    }
    
    setProjects(loadedProjects);
  }

  // Filtra projects baseado na busca
  const filteredProjects = useMemo(() => {
    return projects.filter(project => 
      project.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
          <Box size={20} className="text-indigo-600" />
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            {folderName}
          </h1>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            ({projects.length} projects)
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center gap-3">
        {/* Search */}
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-800 border-0 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <Box size={48} className="mb-4 opacity-30" />
            <p className="text-lg mb-2">
              {projects.length === 0 ? 'Nenhum project encontrado' : 'Nenhum project corresponde à busca'}
            </p>
            <p className="text-sm">
              {projects.length === 0 
                ? 'Adicione projects a este space no arquivo .vallnotes.json'
                : 'Tente outro termo de busca'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.path}
                project={project}
                onClick={() => onSelectProject(`${folderRelativePath}/${project.path}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Card de projeto individual
 */
function ProjectCard({ project, onClick }: { project: ProjectInfo; onClick: () => void }) {
  // Mock de stats - em produção viriam do backend
  const mockStats = {
    total: Math.floor(Math.random() * 20) + 5,
    todo: Math.floor(Math.random() * 5) + 1,
    inProgress: Math.floor(Math.random() * 3),
    done: Math.floor(Math.random() * 8),
  };

  const completionRate = mockStats.total > 0 
    ? Math.round((mockStats.done / mockStats.total) * 100) 
    : 0;

  return (
    <button
      onClick={onClick}
      className="text-left p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all group"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
            <LayoutGrid className="w-4 h-4 text-purple-600" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
              {project.name}
            </h3>
            <p className="text-xs text-gray-500">
              {mockStats.total} itens
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-500" />
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>Progresso</span>
          <span>{completionRate}%</span>
        </div>
        <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div 
            className="h-full bg-green-500 rounded-full transition-all"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-gray-400" />
          <span className="text-gray-600 dark:text-gray-400">{mockStats.todo} todo</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-yellow-400" />
          <span className="text-gray-600 dark:text-gray-400">{mockStats.inProgress} in progress</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-400" />
          <span className="text-gray-600 dark:text-gray-400">{mockStats.done} done</span>
        </div>
      </div>
    </button>
  );
}
