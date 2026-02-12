import { useEffect, useState, useRef } from "react";
import { FolderOpen, Plus, Library, ChevronDown, Settings } from "lucide-react";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { WorkspaceBlock } from "./WorkspaceBlock";
import { QuickAddMenu } from "./QuickAddMenu";
import { SettingsModal } from "../settings/SettingsModal";

export function SidebarContainer() {
  // Store state
  // Store state with atomic selectors to prevent re-renders
  const workspaces = useWorkspaceStore(state => state.workspaces);
  const isLoadingWorkspaces = useWorkspaceStore(state => state.isLoadingWorkspaces);
  const isLoadingStructure = useWorkspaceStore(state => state.isLoadingStructure);

  // Local state
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Ref para detectar clique fora do menu
  const menuRef = useRef<HTMLDivElement>(null);

  // Inicializa workspaces ao montar - REMOVIDO (App.tsx já faz isso)
  // useEffect(() => {
  //   initializeWorkspaces();
  // }, [initializeWorkspaces]);

  // Log quando workspaces mudam
  useEffect(() => {
    console.log("[SidebarContainer] Workspaces atualizados:", workspaces.length);
  }, [workspaces]);

  // Fecha menu ao clicar fora (usa click em vez de mousedown para evitar conflitos)
  useEffect(() => {
    if (!showQuickMenu) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowQuickMenu(false);
      }
    };

    // Usa requestAnimationFrame para garantir que não capture o clique atual
    // e para evitar race conditions
    let frameId: number;
    const timeoutId = setTimeout(() => {
      frameId = requestAnimationFrame(() => {
        document.addEventListener("click", handleClickOutside);
      });
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      if (frameId) {
        cancelAnimationFrame(frameId);
      }
      document.removeEventListener("click", handleClickOutside);
    };
  }, [showQuickMenu]);

  // Handler: Abrir configurações
  const handleOpenSettings = () => {
    setShowSettings(true);
  };

  return (
    <>
      <aside className="w-56 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 flex flex-col h-full overflow-hidden">
        {/* Header - Minimalista */}
        <div className="px-3 py-2.5 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Library className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300">Workspaces</h2>
            </div>

            {/* Botão de Configurações */}
            <button
              onClick={handleOpenSettings}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-400
                         hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
              title="Configurações"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lista de Workspaces - Compacta */}
        <div className="flex-1 overflow-y-auto py-1">
          {isLoadingWorkspaces ? (
            <div className="p-6 text-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400 mx-auto mb-2"></div>
              <p className="text-xs text-gray-400">Carregando...</p>
            </div>
          ) : workspaces.length === 0 ? (
            <div className="p-6 text-center">
              <FolderOpen className="w-10 h-10 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-xs text-gray-400">Nenhum workspace</p>
            </div>
          ) : (
            <div>
              {workspaces.map((workspace) => (
                <WorkspaceBlock
                  key={workspace.id}
                  workspace={workspace}
                  isLoading={isLoadingStructure[workspace.id] || false}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer - Minimalista */}
        <div className="p-2 border-t border-gray-100 dark:border-gray-800 relative" ref={menuRef}>
          <button
            onClick={() => setShowQuickMenu(!showQuickMenu)}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 
                       bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700
                       text-gray-700 dark:text-gray-300 rounded-md
                       transition-colors text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${showQuickMenu ? "rotate-180" : ""}`} />
          </button>

          {/* Menu dropdown */}
          {showQuickMenu && (
            <div className="absolute bottom-full left-0 right-0 mb-1">
              <QuickAddMenu onClose={() => setShowQuickMenu(false)} />
            </div>
          )}
        </div>
      </aside>

      {/* Modal de Configurações */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </>
  );
}
