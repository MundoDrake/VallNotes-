import { useState } from "react";
import { X, Folder, FolderOpen, AlertTriangle, Database, Loader2, CheckCircle2 } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useAppSettingsStore } from "../../stores/appSettingsStore";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useMigrateWorkspace } from "../../hooks";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { baseWorkspacePath, setBaseWorkspacePath } = useAppSettingsStore();
  const [isSelecting, setIsSelecting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (!isOpen) return null;

  const handleChangeBasePath = async () => {
    setIsSelecting(true);

    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Selecionar Nova Pasta Base",
      });

      if (selected && typeof selected === "string") {
        setBaseWorkspacePath(selected);
      }
    } catch (err) {
      console.error("[Settings] Erro ao selecionar pasta:", err);
    } finally {
      setIsSelecting(false);
      setShowConfirm(false);
    }
  };

  const handleResetSetup = () => {
    // Limpa o localStorage específico do app
    localStorage.removeItem("notionmd-app-settings");
    // Recarrega a página
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Configurações
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 
                     hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Pasta Base */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Pasta Base de Workspaces
            </h3>
            
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-3">
              <div className="flex items-start gap-3">
                <Folder className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Local atual:
                  </p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-200 break-all">
                    {baseWorkspacePath || "Não configurado"}
                  </p>
                </div>
              </div>
            </div>

            {!showConfirm ? (
              <button
                onClick={() => setShowConfirm(true)}
                disabled={isSelecting}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 
                         hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300
                         rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                <FolderOpen className="w-4 h-4" />
                {isSelecting ? "Selecionando..." : "Mudar Pasta Base"}
              </button>
            ) : (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-2">
                      Atenção: Workspaces existentes não serão movidos automaticamente. 
                      Eles continuarão na pasta atual.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleChangeBasePath}
                        className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-700 text-white 
                                 rounded text-sm font-medium transition-colors"
                      >
                        Confirmar
                      </button>
                      <button
                        onClick={() => setShowConfirm(false)}
                        className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 
                                 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 
                                 rounded text-sm font-medium transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Migração de Dados */}
          <MigrationSection />

          {/* Info */}
          <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Informações
            </h3>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <p>
                <strong>NotionMD v2.0</strong>
              </p>
              <p>
                Workspaces são criados automaticamente na pasta base selecionada.
              </p>
              <p>
                Para reconfigurar completamente o app, limpe os dados do navegador 
                ou clique no botão abaixo.
              </p>
            </div>

            <button
              onClick={handleResetSetup}
              className="mt-4 px-4 py-2 text-sm text-red-600 dark:text-red-400 
                       hover:text-red-700 dark:hover:text-red-300 
                       hover:bg-red-50 dark:hover:bg-red-900/20 
                       rounded-lg transition-colors"
            >
              Resetar Configurações (Reiniciar App)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Componente de Seção de Migração
// ============================================

function MigrationSection() {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const [migratingWorkspaceId, setMigratingWorkspaceId] = useState<string | null>(null);
  const [migrationResults, setMigrationResults] = useState<Record<string, { migrated: number; failed: number }>>({});
  
  const migrateWorkspace = useMigrateWorkspace();

  const handleMigrate = async (workspace: typeof workspaces[0]) => {
    setMigratingWorkspaceId(workspace.id);
    
    try {
      const result = await migrateWorkspace.mutateAsync({
        workspaceId: workspace.id,
        workspacePath: workspace.path,
      });
      
      setMigrationResults(prev => ({
        ...prev,
        [workspace.id]: { migrated: result.migrated, failed: result.failed }
      }));
    } catch (error) {
      console.error("[MigrationSection] Erro ao migrar:", error);
    } finally {
      setMigratingWorkspaceId(null);
    }
  };

  return (
    <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Migração de Dados
      </h3>
      
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Migre dados do formato antigo (arquivos JSON) para o novo formato SQLite.
        Os arquivos originais serão movidos para a pasta <code>_backup</code>.
      </p>

      <div className="space-y-2">
        {workspaces.map(workspace => {
          const isMigrating = migratingWorkspaceId === workspace.id;
          const result = migrationResults[workspace.id];
          
          return (
            <div 
              key={workspace.id}
              className="flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Folder className="w-5 h-5 text-blue-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-200 truncate">
                    {workspace.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {workspace.path}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {result ? (
                  <div className="flex items-center gap-1 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <span className="text-green-600">{result.migrated} itens</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleMigrate(workspace)}
                    disabled={isMigrating}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 
                             disabled:bg-gray-400 text-white rounded-lg text-sm font-medium
                             transition-colors"
                  >
                    {isMigrating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Migrando...</span>
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4" />
                        <span>Migrar</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {workspaces.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            Nenhum workspace configurado
          </p>
        )}
      </div>
    </div>
  );
}
