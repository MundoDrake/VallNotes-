import { useState } from "react";
import { FolderOpen, Folder, ArrowRight } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useAppSettingsStore } from "../../stores/appSettingsStore";

interface FirstSetupModalProps {
  onComplete: () => void;
}

export function FirstSetupModal({ onComplete }: FirstSetupModalProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { setBaseWorkspacePath, completeSetup } = useAppSettingsStore();

  const handleSelectFolder = async () => {
    setIsSelecting(true);
    setError(null);

    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Escolher Pasta Base para Workspaces",
      });

      if (selected && typeof selected === "string") {
        setSelectedPath(selected);
      }
    } catch (err) {
      setError("Erro ao selecionar pasta");
      console.error(err);
    } finally {
      setIsSelecting(false);
    }
  };

  const handleConfirm = () => {
    if (selectedPath) {
      setBaseWorkspacePath(selectedPath);
      completeSetup();
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full mx-4 p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Folder className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Bem-vindo ao NotionMD
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Escolha uma pasta onde seus workspaces serão armazenados
          </p>
        </div>

        {/* Content */}
        <div className="space-y-4">
          {selectedPath ? (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FolderOpen className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-green-800 dark:text-green-200">
                    Pasta selecionada:
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-300 truncate">
                    {selectedPath}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 dark:bg-gray-700/50 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
              <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 mb-1">
                Nenhuma pasta selecionada
              </p>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                Clique no botão abaixo para escolher
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleSelectFolder}
              disabled={isSelecting}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 
                       bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600
                       text-gray-700 dark:text-gray-300 rounded-lg font-medium
                       transition-colors disabled:opacity-50"
            >
              <FolderOpen className="w-5 h-5" />
              {isSelecting ? "Selecionando..." : "Escolher Pasta"}
            </button>

            <button
              onClick={handleConfirm}
              disabled={!selectedPath}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 
                       bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 
                       disabled:dark:bg-gray-700 disabled:cursor-not-allowed
                       text-white rounded-lg font-medium transition-colors"
            >
              <span>Começar</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Você pode mudar esta pasta posteriormente nas configurações
          </p>
        </div>
      </div>
    </div>
  );
}
