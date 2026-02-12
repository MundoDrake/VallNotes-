// ============================================
// MigrationDialog - Diálogo de Migração de Dados
// Migra arquivos JSON legados para SQLite
// ============================================

import { useState, useEffect } from "react";
import { 
  Database, 
  FolderOpen, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  FileText,
  Folder
} from "lucide-react";
import { useMigrationStatus, useMigrateWorkspace } from "../../hooks";
import type { Workspace } from "../../types";

interface MigrationDialogProps {
  workspace: Workspace;
  onComplete: () => void;
  onSkip: () => void;
}

export function MigrationDialog({ workspace, onComplete, onSkip }: MigrationDialogProps) {
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<{
    totalFiles: number;
    migrated: number;
    failed: number;
    backupPath: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Hooks
  const { data: migrationStatus, isLoading: isCheckingStatus } = useMigrationStatus(workspace.id);
  const migrateWorkspace = useMigrateWorkspace();

  // Verifica se já está migrado
  const isAlreadyMigrated = migrationStatus?.status === "completed";

  useEffect(() => {
    if (isAlreadyMigrated) {
      onComplete();
    }
  }, [isAlreadyMigrated, onComplete]);

  const handleMigrate = async () => {
    setIsMigrating(true);
    setError(null);

    try {
      const result = await migrateWorkspace.mutateAsync({
        workspaceId: workspace.id,
        workspacePath: workspace.path,
      });

      setMigrationResult({
        totalFiles: result.totalFiles,
        migrated: result.migrated,
        failed: result.failed,
        backupPath: result.backupPath,
      });

      // Aguarda um momento para mostrar o resultado antes de completar
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido durante a migração");
    } finally {
      setIsMigrating(false);
    }
  };

  // Loading state enquanto verifica status
  if (isCheckingStatus) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full mx-4 p-8">
          <div className="flex flex-col items-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              Verificando status do workspace...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Se já migrado, não mostra nada
  if (isAlreadyMigrated) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-lg w-full mx-4 p-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Database className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Migrar Dados
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            O workspace <strong>{workspace.name}</strong> contém dados no formato antigo
          </p>
        </div>

        {/* Content */}
        <div className="space-y-4">
          {!migrationResult ? (
            <>
              {/* Info sobre o processo */}
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-1">
                      O que será migrado?
                    </p>
                    <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                      <li>• Notas e pastas</li>
                      <li>• Propriedades (status, prioridade, etc.)</li>
                      <li>• Conteúdo do editor</li>
                      <li>• Metadados (datas de criação/edição)</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Backup info */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <FolderOpen className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
                      Backup automático
                    </p>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Os arquivos originais serão movidos para <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">_backup/</code> dentro da pasta do workspace
                    </p>
                  </div>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-red-800 dark:text-red-200">
                        Erro na migração
                      </p>
                      <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                        {error}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="space-y-3 pt-4">
                <button
                  onClick={handleMigrate}
                  disabled={isMigrating}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 
                           bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 
                           disabled:dark:bg-gray-700 disabled:cursor-not-allowed
                           text-white rounded-lg font-medium transition-colors"
                >
                  {isMigrating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Migrando...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-5 h-5" />
                      <span>Iniciar Migração</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>

                <button
                  onClick={onSkip}
                  disabled={isMigrating}
                  className="w-full px-4 py-3 text-gray-600 dark:text-gray-400 
                           hover:text-gray-800 dark:hover:text-gray-200
                           text-sm font-medium transition-colors"
                >
                  Pular por enquanto
                </button>
              </div>
            </>
          ) : (
            /* Resultado da migração */
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Migração Concluída!
              </h3>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Folder className="w-4 h-4 text-gray-500" />
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                      {migrationResult.totalFiles}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">Total encontrado</p>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <FileText className="w-4 h-4 text-green-600" />
                    <span className="text-2xl font-bold text-green-600">
                      {migrationResult.migrated}
                    </span>
                  </div>
                  <p className="text-xs text-green-600">Migrados</p>
                </div>

                {migrationResult.failed > 0 && (
                  <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <AlertCircle className="w-4 h-4 text-red-600" />
                      <span className="text-2xl font-bold text-red-600">
                        {migrationResult.failed}
                      </span>
                    </div>
                    <p className="text-xs text-red-600">Falhas</p>
                  </div>
                )}
              </div>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                Abrindo workspace...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
