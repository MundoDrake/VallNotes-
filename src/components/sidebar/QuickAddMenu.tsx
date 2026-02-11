import { useState, useEffect } from "react";
import { Plus, FolderOpen, ClipboardPaste, Star, Folder } from "lucide-react";
import { exists } from "@tauri-apps/plugin-fs";
import { getFavoriteFolders, addFavoriteFolder, type FavoriteFolder } from "../../services/database";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useAppSettingsStore } from "../../stores/appSettingsStore";
import { createWorkspaceAuto } from "../../services/workspaceManager";

interface QuickAddMenuProps {
  onClose: () => void;
}

export function QuickAddMenu({ onClose }: QuickAddMenuProps) {
  const [favoriteFolders, setFavoriteFolders] = useState<FavoriteFolder[]>([]);
  const [showPasteInput, setShowPasteInput] = useState(false);
  const [pastePath, setPastePath] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store
  const { addWorkspace, activeFilePath, activeWorkspaceId, workspaces, initializeWorkspaces } = useWorkspaceStore();
  const { baseWorkspacePath } = useAppSettingsStore();

  // Carrega pastas favoritas
  useEffect(() => {
    loadFavoriteFolders();
  }, []);

  const loadFavoriteFolders = async () => {
    try {
      const folders = await getFavoriteFolders();
      console.log("[QuickAddMenu] Pastas favoritas carregadas:", folders);
      setFavoriteFolders(folders);
    } catch (error) {
      console.error("[QuickAddMenu] Erro ao carregar pastas favoritas:", error);
    }
  };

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

  // Handler: Usar pasta favorita
  const handleUseFavorite = async (folder: FavoriteFolder, event?: React.MouseEvent) => {
    console.log("[QuickAddMenu] Pasta favorita clicada:", folder.name, folder.path);
    
    // Previne propagação do evento
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Verifica se a pasta ainda existe
      const pathExists = await exists(folder.path);
      console.log("[QuickAddMenu] Pasta favorita existe?", pathExists);
      
      if (!pathExists) {
        setError(`A pasta "${folder.name}" não foi encontrada. Ela pode ter sido movida ou deletada.`);
        return;
      }

      await addWorkspaceFromPath(folder.path, folder.name);
    } catch (err) {
      console.error("[QuickAddMenu] Erro ao usar pasta favorita:", err);
      setError("Erro: " + (err instanceof Error ? err.message : "Erro desconhecido"));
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
      console.log("[QuickAddMenu] Chamando createWorkspaceAuto...");
      const newWorkspace = await createWorkspaceAuto(baseWorkspacePath);
      console.log("[QuickAddMenu] Workspace criado:", newWorkspace);
      
      console.log("[QuickAddMenu] Chamando initializeWorkspaces...");
      await initializeWorkspaces();
      console.log("[QuickAddMenu] initializeWorkspaces completado!");
      
      console.log("[QuickAddMenu] Fechando menu...");
      onClose();
    } catch (err) {
      console.error("[QuickAddMenu] Erro ao criar workspace:", err);
      setError(err instanceof Error ? err.message : "Erro ao criar workspace");
    } finally {
      setIsLoading(false);
    }
  };

  // Handler: Adicionar pasta atual aos favoritos
  const handleAddToFavorites = async () => {
    console.log("[QuickAddMenu] Adicionar aos favoritos clicado");
    
    if (!activeWorkspaceId || !activeFilePath) {
      setError("Nenhum arquivo aberto");
      return;
    }

    const workspace = workspaces.find(w => w.id === activeWorkspaceId);
    if (!workspace) return;

    try {
      // Normaliza o path
      const normalizedPath = activeFilePath.replace(/\\/g, '/');
      const pathParts = normalizedPath.split('/');
      pathParts.pop();
      const relativeDir = pathParts.join('/');
      
      const { join } = await import('@tauri-apps/api/path');
      
      let fullPath: string;
      let folderName: string;
      
      if (!relativeDir) {
        fullPath = workspace.path;
        folderName = workspace.name;
      } else {
        fullPath = await join(workspace.path, relativeDir);
        folderName = pathParts[pathParts.length - 1] || relativeDir;
      }

      console.log("[QuickAddMenu] Adicionando favorito:", folderName, fullPath);

      const newFavorite: FavoriteFolder = {
        id: crypto.randomUUID(),
        name: folderName,
        path: fullPath,
        order: favoriteFolders.length,
        createdAt: new Date().toISOString(),
      };
      
      await addFavoriteFolder(newFavorite);
      console.log("[QuickAddMenu] Favorito adicionado com sucesso");
      await loadFavoriteFolders();
    } catch (error) {
      console.error("[QuickAddMenu] Erro ao adicionar favorito:", error);
      setError("Esta pasta já está nos favoritos ou ocorreu um erro");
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

        {/* Pastas favoritas */}
        {favoriteFolders.length > 0 && (
          <div className="border-t border-gray-100 dark:border-gray-700">
            <div className="px-3 py-1.5 text-xs text-gray-500 dark:text-gray-400">
              Pastas favoritas ({favoriteFolders.length})
            </div>
            {favoriteFolders.map((folder) => (
              <button
                key={folder.id}
                onClick={(e) => handleUseFavorite(folder, e)}
                disabled={isLoading}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 
                         dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700
                         disabled:opacity-50 transition-colors text-left"
              >
                <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                <span className="truncate">{folder.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Adicionar aos favoritos (se tiver arquivo aberto) */}
        {activeFilePath && (
          <button
            onClick={handleAddToFavorites}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-600 
                     dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="flex-1 text-left">Salvar pasta atual nos favoritos</span>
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
