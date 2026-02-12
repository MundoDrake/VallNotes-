import { useState } from "react";
import { FolderOpen, ClipboardPaste, Folder } from "lucide-react";
import { exists, mkdir, writeTextFile } from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useAppSettingsStore } from "../../stores/appSettingsStore";

interface QuickAddMenuProps {
  onClose: () => void;
}

export function QuickAddMenu({ onClose }: QuickAddMenuProps) {
  const [showPasteInput, setShowPasteInput] = useState(false);
  const [pastePath, setPastePath] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store
  const { addWorkspace, activeFilePath, activeWorkspaceId, workspaces, initializeWorkspaces } = useWorkspaceStore();
  const { baseWorkspacePath } = useAppSettingsStore();

  // Handler: Usar pasta atual
  const handleUseCurrentFolder = async () => {
    console.log("[QuickAddMenu] Usar pasta atual clicado");
    console.log("[QuickAddMenu] activeWorkspaceId:", activeWorkspaceId);
    console.log("[QuickAddMenu] activeFilePath:", activeFilePath);

    if (!activeWorkspaceId || !activeFilePath) {
      setError("Nenhum arquivo aberto. Abra uma nota primeiro.");
      return;
    }

    const workspace = workspaces.find(w => w.id === activeWorkspaceId);
    if (!workspace) {
      setError("Workspace não encontrado");
      return;
    }

    console.log("[QuickAddMenu] Workspace atual:", workspace.name, "path:", workspace.path);

    try {
      // Normaliza o separador de diretório (Windows vs Unix)
      const normalizedPath = activeFilePath.replace(/\\/g, '/');
      const pathParts = normalizedPath.split('/');
      pathParts.pop(); // Remove o nome do arquivo
      const relativeDir = pathParts.join('/');

      console.log("[QuickAddMenu] Diretório relativo:", relativeDir);

      // Importa join dinamicamente
      const { join } = await import('@tauri-apps/api/path');

      let fullPath: string;
      let folderName: string;

      if (!relativeDir) {
        // Se não tem subdiretório, usa a raiz do workspace
        fullPath = workspace.path;
        folderName = workspace.name;
        console.log("[QuickAddMenu] Usando raiz do workspace:", fullPath);
      } else {
        // Constroi o caminho completo
        fullPath = await join(workspace.path, relativeDir);
        folderName = pathParts[pathParts.length - 1] || "Pasta";
        console.log("[QuickAddMenu] Caminho completo:", fullPath, "nome:", folderName);
      }

      // Verifica se o caminho existe
      const pathExists = await exists(fullPath);
      console.log("[QuickAddMenu] Caminho existe?", pathExists);

      if (!pathExists) {
        setError("Caminho não encontrado no sistema de arquivos");
        return;
      }

      await addWorkspaceFromPath(fullPath, folderName);
    } catch (err) {
      console.error("[QuickAddMenu] Erro em Usar pasta atual:", err);
      setError("Erro ao acessar pasta: " + (err instanceof Error ? err.message : "Erro desconhecido"));
    }
  };

  // Handler: Colar caminho
  const handlePastePath = async () => {
    console.log("[QuickAddMenu] Colar caminho clicado");

    if (!pastePath.trim()) {
      setError("Digite um caminho válido");
      return;
    }

    // Remove aspas se houver (comum ao copiar do Windows Explorer)
    let finalPath = pastePath.trim().replace(/^["']|["']$/g, '');
    console.log("[QuickAddMenu] Caminho limpo:", finalPath);

    setIsLoading(true);
    setError(null);

    try {
      // Verifica se o caminho existe
      console.log("[QuickAddMenu] Verificando se existe:", finalPath);
      const pathExists = await exists(finalPath);
      console.log("[QuickAddMenu] Caminho existe?", pathExists);

      if (!pathExists) {
        setError("Caminho não encontrado. Verifique se a pasta existe.");
        return;
      }

      // Extrai nome da pasta
      const pathParts = finalPath.split(/[/\\]/);
      const folderName = pathParts[pathParts.length - 1] || "Workspace";
      console.log("[QuickAddMenu] Nome da pasta:", folderName);

      await addWorkspaceFromPath(finalPath, folderName);
    } catch (err) {
      console.error("[QuickAddMenu] Erro ao colar caminho:", err);
      setError("Erro ao verificar caminho: " + (err instanceof Error ? err.message : "Erro desconhecido"));
    } finally {
      setIsLoading(false);
    }
  };

  // Handler: Criar novo workspace automaticamente
  const handleCreateWorkspace = async () => {
    console.log("[QuickAddMenu] Criar Workspace clicado");

    if (!baseWorkspacePath) {
      setError("Pasta base não configurada");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Gera nome único para o workspace
      // Gera nome único para o workspace
      let counter = 1;
      let name = "Workspace";

      // Verifica conflito de nome E caminho
      const isNameTaken = (n: string) => workspaces.some(w => w.name === n);
      const isPathTaken = async (p: string) => {
        // Verifica no estado do app
        if (workspaces.some(w => w.path === p)) return true;
        // Verifica no sistema de arquivos
        return await exists(p);
      };

      while (isNameTaken(name) || await isPathTaken(await join(baseWorkspacePath, name))) {
        counter++;
        name = `Workspace-${counter}`;
      }

      const workspacePath = await join(baseWorkspacePath, name);

      // Cria pasta do workspace com estrutura inicial
      await mkdir(workspacePath, { recursive: true });
      const subFolderPath = await join(workspacePath, "nova pasta");
      await mkdir(subFolderPath, { recursive: true });

      // Cria nota inicial
      const notePath = await join(workspacePath, "nova nota.json");
      const noteContent = {
        id: crypto.randomUUID(),
        title: "nova nota",
        blocks: [
          {
            id: crypto.randomUUID(),
            type: "paragraph",
            props: {
              textAlignment: "left",
              backgroundColor: "default",
              textColor: "default",
            },
            content: [],
          },
        ],
        properties: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: "2.0",
      };
      await writeTextFile(notePath, JSON.stringify(noteContent, null, 2));

      // Adiciona workspace via store (que agora usa Rust backend)
      await addWorkspace(name, workspacePath);

      console.log("[QuickAddMenu] Workspace criado:", name);
      await initializeWorkspaces();
      onClose();
    } catch (err) {
      console.error("[QuickAddMenu] Erro ao criar workspace:", err);
      setError(err instanceof Error ? err.message : "Erro ao criar workspace");
    } finally {
      setIsLoading(false);
    }
  };

  // Função auxiliar para adicionar workspace
  const addWorkspaceFromPath = async (path: string, name: string) => {
    console.log("[QuickAddMenu] Adicionando workspace:", name, "em", path);
    setIsLoading(true);
    setError(null);

    try {
      await addWorkspace(name, path);
      console.log("[QuickAddMenu] Workspace adicionado com sucesso");
      onClose();
    } catch (error) {
      console.error("[QuickAddMenu] Erro ao adicionar workspace:", error);
      setError(error instanceof Error ? error.message : "Erro ao adicionar workspace");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 
                    rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 
                    overflow-hidden z-50">
      {/* Header */}
      <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 
                      bg-gray-50 dark:bg-gray-700/50">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
          Adicionar Workspace
        </span>
      </div>

      {/* Opções */}
      <div className="py-1">
        {/* Usar pasta atual */}
        <button
          onClick={handleUseCurrentFolder}
          disabled={!activeFilePath || isLoading}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 
                   dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700
                   disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <FolderOpen className="w-4 h-4 text-blue-500" />
          <span className="flex-1 text-left">Usar pasta atual</span>
          {activeFilePath && (
            <span className="text-xs text-gray-400 truncate max-w-[100px]">
              {activeFilePath.split('/').slice(-2)[0]}
            </span>
          )}
        </button>

        {/* Colar caminho */}
        {showPasteInput ? (
          <div className="px-3 py-2 border-t border-gray-100 dark:border-gray-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={pastePath}
                onChange={(e) => setPastePath(e.target.value)}
                placeholder="Cole o caminho aqui..."
                className="flex-1 px-2 py-1.5 text-sm bg-gray-50 dark:bg-gray-700 
                         border border-gray-200 dark:border-gray-600 rounded
                         text-gray-900 dark:text-white placeholder-gray-400"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handlePastePath();
                  if (e.key === 'Escape') setShowPasteInput(false);
                }}
                autoFocus
              />
              <button
                onClick={handlePastePath}
                disabled={isLoading}
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded 
                         hover:bg-blue-700 disabled:opacity-50"
              >
                OK
              </button>
            </div>
            {error && showPasteInput && (
              <p className="mt-1 text-xs text-red-500">{error}</p>
            )}
          </div>
        ) : (
          <button
            onClick={() => {
              setShowPasteInput(true);
              setError(null);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 
                     dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <ClipboardPaste className="w-4 h-4 text-green-500" />
            <span className="flex-1 text-left">Colar caminho</span>
          </button>
        )}

        {/* Criar Workspace */}
        <div className="border-t border-gray-100 dark:border-gray-700">
          <button
            onClick={handleCreateWorkspace}
            disabled={isLoading}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 
                     dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700
                     disabled:opacity-50 transition-colors"
          >
            <Folder className="w-4 h-4 text-blue-500" />
            <span className="flex-1 text-left">Criar Workspace</span>
            {isLoading && <span className="text-xs text-gray-400">...</span>}
          </button>
        </div>
      </div>

      {/* Error geral */}
      {error && !showPasteInput && (
        <div className="px-3 py-2 bg-red-50 dark:bg-red-900/20 border-t border-red-100 dark:border-red-800">
          <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}
    </div>
  );
}
