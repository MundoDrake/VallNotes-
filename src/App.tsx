import { useEffect, useState, useRef } from "react";
import { MainLayout } from "./components/layout/MainLayout";
import { FirstSetupModal } from "./components/onboarding/FirstSetupModal";
import { MigrationDialog } from "./components/migration/MigrationDialog";
import { initializeWorkspaces } from "./services/workspace";
import { useWorkspaceStore } from "./stores/workspaceStore";
import { useAppSettingsStore } from "./stores/appSettingsStore";
import { useFileSystemEvents, startWorkspaceWatcher } from "./hooks/useFileSystemEvents";
import { useMigrationStatus } from "./hooks";
import type { Workspace } from "./types";

function App() {
  const [isChecking, setIsChecking] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [workspacePendingMigration, setWorkspacePendingMigration] = useState<Workspace | null>(null);
  
  // Refs para controlar processamento
  const checkedWorkspaces = useRef<Set<string>>(new Set());
  const isCheckingMigration = useRef(false);

  // Store actions
  const initializeStore = useWorkspaceStore((state) => state.initializeWorkspaces);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const { hasCompletedSetup, baseWorkspacePath } = useAppSettingsStore();

  // Query de migração para o workspace atual
  const { data: migrationStatus } = useMigrationStatus(
    workspacePendingMigration?.id || ""
  );

  // Iniciar listener de eventos do sistema de arquivos
  useFileSystemEvents();

  // Inicialização inicial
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

  // Verificar migração quando workspaces são carregados
  useEffect(() => {
    if (workspaces.length === 0 || isCheckingMigration.current) {
      return;
    }

    // Encontra o primeiro workspace que ainda não foi verificado
    const workspaceToCheck = workspaces.find(
      w => !checkedWorkspaces.current.has(w.id)
    );

    if (workspaceToCheck) {
      isCheckingMigration.current = true;
      setWorkspacePendingMigration(workspaceToCheck);
    }
  }, [workspaces]);

  // Processa resultado da verificação de migração
  useEffect(() => {
    if (!workspacePendingMigration || migrationStatus === undefined) {
      return;
    }

    const workspaceId = workspacePendingMigration.id;
    checkedWorkspaces.current.add(workspaceId);

    // Se já está migrado ou não precisa migrar, limpa e continua
    if (migrationStatus?.status === "completed" || migrationStatus === null) {
      setWorkspacePendingMigration(null);
      isCheckingMigration.current = false;
    }
  }, [migrationStatus, workspacePendingMigration]);

  const checkWorkspaces = async () => {
    try {
      if (!hasCompletedSetup || !baseWorkspacePath) {
        console.log("[App] Setup não completo, mostrando onboarding");
        setShowSetup(true);
        setIsChecking(false);
        return;
      }

      console.log("[App] Setup completo, inicializando workspaces...");
      await initializeWorkspaces();
      await initializeStore();
    } catch (error) {
      console.error("[App] Error checking workspaces:", error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleSetupComplete = async () => {
    setShowSetup(false);
    setIsChecking(true);
    
    try {
      await initializeWorkspaces();
      await initializeStore();
    } catch (error) {
      console.error("[App] Error after setup:", error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleMigrationComplete = () => {
    setWorkspacePendingMigration(null);
    isCheckingMigration.current = false;
  };

  const handleMigrationSkip = () => {
    setWorkspacePendingMigration(null);
    isCheckingMigration.current = false;
  };

  if (isChecking) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (showSetup) {
    return <FirstSetupModal onComplete={handleSetupComplete} />;
  }

  if (workspacePendingMigration && migrationStatus?.status !== "completed") {
    return (
      <>
        <MainLayout />
        <MigrationDialog
          workspace={workspacePendingMigration}
          onComplete={handleMigrationComplete}
          onSkip={handleMigrationSkip}
        />
      </>
    );
  }

  return <MainLayout />;
}

export default App;
