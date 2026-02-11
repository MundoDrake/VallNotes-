import { useState } from "react";
import { FolderOpen, FileText, Sparkles } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { initializeVault, setVaultPath } from "../../services";

interface VaultSetupProps {
  onVaultSelected: () => void;
}

export function VaultSetup({ onVaultSelected }: VaultSetupProps) {
  const [isSelecting, setIsSelecting] = useState(false);

  const handleSelectVault = async () => {
    setIsSelecting(true);
    try {
      // Abre diálogo de seleção de pasta
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Selecionar Pasta do Vault",
      });

      if (selected && typeof selected === "string") {
        // Inicializa estrutura do vault
        await initializeVault(selected);

        // Salva path no banco
        await setVaultPath(selected);

        // Notifica app
        onVaultSelected();
      }
    } catch (error) {
      console.error("Error selecting vault:", error);
      alert("Erro ao selecionar pasta. Tente novamente.");
    } finally {
      setIsSelecting(false);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="text-center max-w-md px-6">
        <div className="mb-8">
          <div className="w-20 h-20 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center shadow-lg">
            <FileText className="w-10 h-10 text-white" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Bem-vindo ao NotionMD
        </h1>

        <p className="text-gray-600 dark:text-gray-300 mb-8">
          Seu espaço para notas com blocos estilo Notion. Tudo armazenado
          localmente em arquivos JSON.
        </p>

        <div className="space-y-4">
          <button
            onClick={handleSelectVault}
            disabled={isSelecting}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 
                       bg-blue-600 hover:bg-blue-700 text-white rounded-xl
                       transition-colors font-medium text-lg
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FolderOpen className="w-5 h-5" />
            {isSelecting ? "Selecionando..." : "Selecionar Pasta do Vault"}
          </button>

          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <Sparkles className="w-4 h-4" />
            <span>Seus dados ficam na pasta que você escolher</span>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-400 dark:text-gray-500">
            Notas salvas em formato JSON • Cache local em SQLite
          </p>
        </div>
      </div>
    </div>
  );
}
