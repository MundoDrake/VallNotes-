import { Folder, FileText, ChevronUp, Database, LayoutGrid } from 'lucide-react';
import type { Workspace, FileSystemNode } from '../../types';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { Breadcrumb } from './Breadcrumb';
import { buildBreadcrumbs } from '../../utils/breadcrumbs';
import { readVallNotesConfig } from '../../services/vallnotes';
import { useState, useEffect } from 'react';

interface FolderExplorerProps {
  workspace: Workspace;
  folderPath: string;
  folderRelativePath: string;
  folderName: string;
}

export function FolderExplorer({
  workspace,
  folderPath,
  folderRelativePath,
  folderName,
}: FolderExplorerProps) {
  const navigateUp = useWorkspaceStore((state) => state.navigateUp);
  const navigateToFolder = useWorkspaceStore((state) => state.navigateToFolder);
  const selectFile = useWorkspaceStore((state) => state.selectFile);
  const openProjectView = useWorkspaceStore((state) => state.openProjectView);
  const workspaceStructures = useWorkspaceStore((state) => state.workspaceStructures);
  const folderConfigsCache = useWorkspaceStore((state) => state.folderConfigsCache);
  const setFolderConfig = useWorkspaceStore((state) => state.setFolderConfig);
  
  const [hasDatabaseConfig, setHasDatabaseConfig] = useState<boolean | null>(null);

  // Verifica se a pasta tem configuração de Database (com cache)
  useEffect(() => {
    let isMounted = true;
    
    const checkConfig = async () => {
      // Primeiro verifica no cache
      const cachedConfig = folderConfigsCache[folderPath];
      if (cachedConfig !== undefined) {
        if (isMounted) {
          setHasDatabaseConfig(!!cachedConfig);
        }
        return;
      }
      
      // Se não está no cache, lê do disco e salva no cache
      try {
        const config = await readVallNotesConfig(folderPath);
        if (isMounted) {
          setHasDatabaseConfig(!!config && (config.type === 'project' || config.type === 'space'));
          // Salva no cache para próximas navegações
          setFolderConfig(folderPath, config);
        }
      } catch {
        if (isMounted) {
          setHasDatabaseConfig(false);
          setFolderConfig(folderPath, null);
        }
      }
    };
    
    checkConfig();
    
    return () => {
      isMounted = false;
    };
  }, [folderPath, folderConfigsCache, setFolderConfig]);

  // Busca os arquivos da pasta atual
  const files = (() => {
    const structure = workspaceStructures[workspace.id];
    if (!structure) return [];

    const findFolder = (nodes: FileSystemNode[]): FileSystemNode[] => {
      for (const node of nodes) {
        if (node.path === folderPath) {
          return node.children || [];
        }
        if (node.children) {
          const found = findFolder(node.children);
          if (found.length > 0) return found;
        }
      }
      return [];
    };

    return findFolder(structure);
  })();

  const breadcrumbs = buildBreadcrumbs(folderRelativePath, workspace.name);

  const handleNavigate = (relativePath: string) => {
    if (!relativePath) {
      navigateToFolder(workspace.path, '', workspace.name);
    } else {
      const absolutePath = `${workspace.path}/${relativePath}`;
      const name = relativePath.split('/').pop() || relativePath;
      navigateToFolder(absolutePath, relativePath, name);
    }
  };

  const handleItemClick = (node: FileSystemNode) => {
    if (node.type === 'folder') {
      navigateToFolder(node.path, node.relativePath, node.name);
    } else {
      selectFile(workspace.id, node.relativePath);
    }
  };

  const handleOpenAsDatabase = () => {
    openProjectView(folderPath, folderRelativePath, folderName);
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header com Breadcrumbs */}
      <div className="h-14 flex items-center px-4 border-b border-gray-200 dark:border-gray-800">
        <button
          onClick={navigateUp}
          className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 
                   hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors mr-2
                   flex-shrink-0"
          title="Voltar para pasta anterior"
        >
          <ChevronUp size={20} />
        </button>

        <div className="flex-1 min-w-0 mr-4">
          <Breadcrumb 
            items={breadcrumbs} 
            onNavigate={handleNavigate} 
          />
        </div>

        {/* Botões de ação */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {hasDatabaseConfig ? (
            <button
              onClick={handleOpenAsDatabase}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm 
                       bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300
                       hover:bg-purple-200 dark:hover:bg-purple-900/50
                       rounded-lg transition-colors"
              title="Abrir como Database (Tabela/Kanban)"
            >
              <Database className="w-4 h-4" />
              <span className="hidden sm:inline">Database</span>
            </button>
          ) : (
            <button
              onClick={handleOpenAsDatabase}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm 
                       text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800
                       rounded-lg transition-colors"
              title="Converter para Database"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Criar Database</span>
            </button>
          )}
        </div>
      </div>

      {/* Lista de arquivos/pastas */}
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {files.map((node) => (
            <button
              key={node.path}
              onClick={() => handleItemClick(node)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                // Inicia renome no duplo clique
                const store = useWorkspaceStore.getState();
                const displayName = node.type === 'file' && node.noteMeta 
                  ? node.noteMeta.title 
                  : node.name;
                store.startRenaming(node.path, node.type, false, displayName);
              }}
              className="flex flex-col items-center p-4 rounded-xl hover:bg-gray-100 
                       dark:hover:bg-gray-800 transition-all group cursor-pointer
                       border border-transparent hover:border-gray-200 dark:hover:border-gray-700"
            >
              {node.type === 'folder' ? (
                <Folder className="w-16 h-16 text-yellow-500 mb-3 group-hover:scale-110 transition-transform" />
              ) : (
                <FileText className="w-16 h-16 text-blue-400 mb-3 group-hover:scale-110 transition-transform" />
              )}
              <span className="text-sm text-center text-gray-700 dark:text-gray-300 
                             truncate w-full max-w-full px-1">
                {node.type === 'file' && node.noteMeta 
                  ? node.noteMeta.title 
                  : node.name}
              </span>
              <span className="text-xs text-gray-400 mt-1">
                {node.type === 'folder' ? 'Pasta' : 'Nota'}
              </span>
            </button>
          ))}
        </div>

        {files.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
            <Folder className="w-20 h-20 mb-4 opacity-20" />
            <p className="text-lg">Pasta vazia</p>
            <p className="text-sm mt-2">Use o menu + para criar notas ou pastas</p>
          </div>
        )}
      </div>
    </div>
  );
}
