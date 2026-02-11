import { useEffect } from "react";
import { Menu, PanelLeftClose } from "lucide-react";
import { SidebarContainer } from "../sidebar/SidebarContainer";
import { BlockEditor } from "../editor/BlockEditor";
import { ProjectDashboard } from "../views/ProjectDashboard";
import { FolderExplorer } from "../navigation/FolderExplorer";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useUIStore } from "../../stores/uiStore";
import { decodeFilePath, encodeFilePath } from "../../types/workspace";

export function MainLayout() {
  // Store state
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const activeFilePath = useWorkspaceStore((state) => state.activeFilePath);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const selectFile = useWorkspaceStore((state) => state.selectFile);
  const projectView = useWorkspaceStore((state) => state.projectView);
  const explorerView = useWorkspaceStore((state) => state.explorerView);
  const closeProjectView = useWorkspaceStore((state) => state.closeProjectView);
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);

  // Atalho de teclado Ctrl/Cmd + B
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar]);

  // Decodifica o path ativo
  const decodedPath = activeFilePath ? decodeFilePath(activeFilePath) : null;
  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId);

  // Handler para abrir nota a partir da tabela
  const handleSelectNoteFromTable = (relativePath: string) => {
    if (activeWorkspaceId) {
      selectFile(activeWorkspaceId, encodeFilePath(relativePath));
      closeProjectView(); // Volta para o editor
    }
  };



  return (
    <div className="h-screen flex bg-white dark:bg-gray-900 overflow-hidden">
      {/* Sidebar com animação */}
      <div 
        className={`flex-shrink-0 transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'w-56 opacity-100' : 'w-0 opacity-0 overflow-hidden'
        }`}
      >
        <SidebarContainer />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Header com botão de toggle */}
        <div className="h-10 flex items-center px-3 border-b border-gray-100 dark:border-gray-800">
          <button
            onClick={toggleSidebar}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-400
                       hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
            title={sidebarOpen ? "Fechar sidebar (Ctrl+B)" : "Abrir sidebar (Ctrl+B)"}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
          
          {/* Breadcrumb ou informação do documento */}
          {activeFilePath && !projectView && (
            <span className="ml-3 text-xs text-gray-400 truncate">
              {decodedPath}
            </span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {explorerView && activeWorkspace ? (
            // 1. Explorer View (navegação em pastas)
            <FolderExplorer
              workspace={activeWorkspace}
              folderPath={explorerView.folderPath}
              folderRelativePath={explorerView.folderRelativePath}
              folderName={explorerView.folderName}
            />
          ) : projectView && activeWorkspace ? (
            // 2. Project Dashboard (modo Database)
            <ProjectDashboard
              workspace={activeWorkspace}
              folderPath={projectView.folderPath}
              folderRelativePath={projectView.folderRelativePath}
              folderName={projectView.folderName}
              onBack={closeProjectView}
              onSelectNote={handleSelectNoteFromTable}
            />
          ) : activeWorkspaceId && decodedPath ? (
            // 3. Editor de notas
            <BlockEditor
              workspaceId={activeWorkspaceId}
              relativePath={decodedPath}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <p className="text-lg mb-2">Selecione uma pasta ou nota</p>
                <p className="text-sm">Navegue pela sidebar ou crie novos itens</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
