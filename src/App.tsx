import { useEffect, useState } from "react";
import { MainLayout } from "./components/layout/MainLayout";
import { FirstSetupModal } from "./components/onboarding/FirstSetupModal";
import { initializeWorkspaces } from "./services/workspace";
import { useWorkspaceStore } from "./stores/workspaceStore";
import { useAppSettingsStore } from "./stores/appSettingsStore";
import { useFileSystemEvents, startWorkspaceWatcher } from "./hooks/useFileSystemEvents";

function App() {
  const [isChecking, setIsChecking] = useState(true);
  const [showSetup, setShowSetup] = useState(false);

  // Store actions
  const initializeStore = useWorkspaceStore((state) => state.initializeWorkspaces);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const { hasCompletedSetup, baseWorkspacePath } = useAppSettingsStore();

  // Iniciar listener de eventos do sistema de arquivos
  useFileSystemEvents();

  useEffect(() => {
    checkWorkspaces();
  }, []);

  // Iniciar watchers para todos os workspaces quando carregados
  useEffect(() => {
    const startWatchers = async () => {
      for (const workspace of workspaces) {
        try {
          await startWorkspaceWatcher(workspace.id, workspace.path);
        } catch (error) {
          console.error(`[App] Erro ao iniciar watcher para ${workspace.name}:`, error);
        }
      }
    };

    if (workspaces.length > 0) {
      startWatchers();
    }
  }, [workspaces]);

  const checkWorkspaces = async () => {
    try {
      // PRIMEIRO: Verifica se já completou o setup inicial
      // Isso deve ser feito antes de qualquer inicialização que possa falhar
      if (!hasCompletedSetup || !baseWorkspacePath) {
        console.log("[App] Setup não completo, mostrando onboarding");
        setShowSetup(true);
        setIsChecking(false);
        return;
      }

      console.log("[App] Setup completo, inicializando workspaces...");

      // Migra dados legados e carrega workspaces
      await initializeWorkspaces();

      // Inicializa store (que por sua vez carrega os workspaces)
      await initializeStore();
    } catch (error) {
      console.error("[App] Error checking workspaces:", error);
      // Mesmo com erro, não mostramos setup novamente se já foi completado
    } finally {
      setIsChecking(false);
    }
  };

  const handleSetupComplete = async () => {
    setShowSetup(false);
    setIsChecking(true);
    
    try {
      // Recarrega workspaces após setup
      await initializeWorkspaces();
      await initializeStore();
    } catch (error) {
      console.error("[App] Error after setup:", error);
    } finally {
      setIsChecking(false);
    }
  };

  if (isChecking) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Mostra modal de setup se necessário
  if (showSetup) {
    return <FirstSetupModal onComplete={handleSetupComplete} />;
  }

  // Renderiza app normal
  return <MainLayout />;
}

export default App;
