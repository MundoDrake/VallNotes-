import { useEffect } from "react";
import { Menu, PanelLeftClose, LayoutTemplate, SplitSquareHorizontal } from "lucide-react";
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
  const layoutMode = useWorkspaceStore((state) => state.layoutMode);
  const setLayoutMode = useWorkspaceStore((state) => state.setLayoutMode);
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
      // Não fecha mais o projectView - mantém o contexto visível
    }
  };

  // Determina o que renderizar
  const hasContext = !!(explorerView || projectView) && !!activeWorkspace;
  const hasEditor = !!(activeWorkspaceId && decodedPath);
  
  // Modo split: mostra contexto + editor lado a lado
  // Modo full: mostra apenas um ou outro
  const isSplitMode = layoutMode === 'split' && hasContext && hasEditor;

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
        {/* Header com botão de toggle e controle de layout */}
        <div className="h-10 flex items-center justify-between px-3 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center">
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
            {activeFilePath && (
              <span className="ml-3 text-xs text-gray-400 truncate">
                {decodedPath}
              </span>
            )}
          </div>

          {/* Controle de layout (aparece quando temos contexto + editor) */}
          {hasContext && hasEditor && (
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded p-0.5">
              <button
                onClick={() => setLayoutMode('full')}
                className={`p-1.5 rounded transition-colors ${
                  layoutMode === 'full' 
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Modo Full"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setLayoutMode('split')}
                className={`p-1.5 rounded transition-colors ${
                  layoutMode === 'split' 
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Modo Split"
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {isSplitMode ? (
            // SPLIT MODE: Contexto + Editor lado a lado
            <div className="h-full flex">
              {/* Context Panel (esquerda) */}
              <div className="w-1/2 h-full border-r border-gray-200 dark:border-gray-700 overflow-auto">
                {explorerView ? (
                  <FolderExplorer
                    workspace={activeWorkspace!}
                    folderPath={explorerView.folderPath}
                    folderRelativePath={explorerView.folderRelativePath}
                    folderName={explorerView.folderName}
                  />
                ) : projectView ? (
                  <ProjectDashboard
                    workspace={activeWorkspace!}
                    folderPath={projectView.folderPath}
                    folderRelativePath={projectView.folderRelativePath}
                    folderName={projectView.folderName}
                    onBack={closeProjectView}
                    onSelectNote={handleSelectNoteFromTable}
                  />
                ) : null}
              </div>

              {/* Editor Panel (direita) */}
              <div className="w-1/2 h-full overflow-auto">
                <BlockEditor
                  workspaceId={activeWorkspaceId!}
                  relativePath={decodedPath!}
                />
              </div>
            </div>
          ) : hasContext ? (
            // FULL MODE: Apenas Contexto
            explorerView && activeWorkspace ? (
              <FolderExplorer
                workspace={activeWorkspace}
                folderPath={explorerView.folderPath}
                folderRelativePath={explorerView.folderRelativePath}
                folderName={explorerView.folderName}
              />
            ) : projectView && activeWorkspace ? (
              <ProjectDashboard
                workspace={activeWorkspace}
                folderPath={projectView.folderPath}
                folderRelativePath={projectView.folderRelativePath}
                folderName={projectView.folderName}
                onBack={closeProjectView}
                onSelectNote={handleSelectNoteFromTable}
              />
            ) : null
          ) : hasEditor ? (
            // FULL MODE: Apenas Editor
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
