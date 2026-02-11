import { useState, useEffect, useMemo, memo, useCallback } from "react";
import { ChevronRight, ChevronDown, Folder, FileText, MoreVertical, FolderPlus, FilePlus, Edit3, Trash2, Box, LayoutGrid, Settings } from "lucide-react";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { readFolderConfig, createDefaultFolderConfig } from "../../services/folderConfig";
import type { FileSystemNode } from "../../types";

interface FileSystemItemProps {
  node: FileSystemNode;
  level: number;
  folderConfigs?: Map<string, boolean>; // Cache de configs passado do pai
}

// Seletores otimizados para evitar re-renderizações
const useIsExpanded = (path: string) => useWorkspaceStore(useCallback(state => state.expandedFolders.has(path), [path]));
const useIsActive = (workspaceId: string, relativePath: string) => useWorkspaceStore(useCallback(state => 
  state.activeWorkspaceId === workspaceId && state.activeFilePath === relativePath, 
  [workspaceId, relativePath]
));
const useIsRenaming = (path: string) => useWorkspaceStore(useCallback(state => state.renamingItem?.path === path, [path]));

export const FileSystemItem = memo(function FileSystemItem({ node, level, folderConfigs }: FileSystemItemProps) {
  // Store actions - estabilizados com useCallback
  const toggleFolder = useWorkspaceStore(useCallback(state => state.toggleFolder, []));
  const expandFolder = useWorkspaceStore(useCallback(state => state.expandFolder, []));
  const selectFile = useWorkspaceStore(useCallback(state => state.selectFile, []));
  const createFolderWithRename = useWorkspaceStore(useCallback(state => state.createFolderWithRename, []));
  const createNoteWithRenameAndOpen = useWorkspaceStore(useCallback(state => state.createNoteWithRenameAndOpen, []));
  const deleteItem = useWorkspaceStore(useCallback(state => state.deleteItem, []));
  const openProjectView = useWorkspaceStore(useCallback(state => state.openProjectView, []));
  const navigateToFolder = useWorkspaceStore(useCallback(state => state.navigateToFolder, []));
  const startRenaming = useWorkspaceStore(useCallback(state => state.startRenaming, []));
  const cancelRenaming = useWorkspaceStore(useCallback(state => state.cancelRenaming, []));
  const confirmRename = useWorkspaceStore(useCallback(state => state.confirmRename, []));
  
  // Valores computados com seletores específicos
  const isExpanded = useIsExpanded(node.path);
  const isActive = useIsActive(node.workspaceId, node.relativePath);
  const isRenaming = useIsRenaming(node.path);

  // Local state
  const [showMenu, setShowMenu] = useState(false);
  const [hasFolderConfigLocal, setHasFolderConfigLocal] = useState<boolean | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // Usa cache do pai se disponível, senão carrega localmente
  const hasFolderConfig = useMemo(() => {
    if (node.type !== 'folder') return false;
    if (folderConfigs?.has(node.path)) {
      return folderConfigs.get(node.path)!;
    }
    return hasFolderConfigLocal ?? false;
  }, [node.type, node.path, folderConfigs, hasFolderConfigLocal]);

  // Verifica se pasta tem folder-config.json (apenas se não temos do pai)
  useEffect(() => {
    if (node.type !== 'folder') return;
    if (folderConfigs?.has(node.path)) return; // Já temos do cache do pai
    
    let isMounted = true;
    
    // Carrega config imediatamente sem delay
    const loadConfig = async () => {
      try {
        const config = await readFolderConfig(node.path);
        if (isMounted) {
          setHasFolderConfigLocal(!!config);
        }
      } catch {
        if (isMounted) {
          setHasFolderConfigLocal(false);
        }
      }
    };
    
    loadConfig();

    return () => {
      isMounted = false;
    };
  }, [node.path, node.type, folderConfigs]);

  // Indentação reduzida para sidebar compacta
  const paddingLeft = level * 8 + 4;

  // Handler: Toggle pasta (apenas expandir/colapsar)
  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.type === "folder") {
      toggleFolder(node.path);
    }
  };

  // Handler: Selecionar arquivo ou navegar para pasta
  const handleSelect = (e: React.MouseEvent) => {
    // Evita que o clique se propague se estiver em modo de renome
    if (isRenaming) {
      e.stopPropagation();
      return;
    }
    
    if (node.type === "file") {
      selectFile(node.workspaceId, node.relativePath);
    } else {
      // Verifica se é uma pasta com Database (tem folder-config.json)
      if (hasFolderConfig) {
        openProjectView(node.path, node.relativePath, node.name);
      } else {
        // Pasta normal - navega para modo Explorer
        navigateToFolder(node.path, node.relativePath, node.name);
      }
      // Expande na sidebar para mostrar onde estamos
      if (!isExpanded) {
        expandFolder(node.path);
      }
    }
  };

  // Handler: Criar pasta (sem popup, com rename automático)
  const handleCreateFolder = async () => {
    try {
      await createFolderWithRename(node.workspaceId, node.path);
      if (!isExpanded) toggleFolder(node.path);
    } catch (error) {
      console.error("Erro ao criar pasta:", error);
    }
    setShowMenu(false);
  };

  // Handler: Criar nota (sem popup, abre no editor)
  const handleCreateNote = async () => {
    try {
      await createNoteWithRenameAndOpen(node.workspaceId, node.path);
    } catch (error) {
      console.error("Erro ao criar nota:", error);
    }
    setShowMenu(false);
  };

  // Handler: Renomear (usando estado global)
  const handleRenameSubmit = () => {
    confirmRename(renameValue);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      cancelRenaming();
    }
  };

  // Handler: Iniciar renome manual
  const handleStartRename = () => {
    const displayName = node.type === 'file' && node.noteMeta 
      ? node.noteMeta.title 
      : node.name.replace(/\.json$/, "");
    setRenameValue(displayName);
    startRenaming(node.path, node.type, false, displayName);
  };

  // Handler: Deletar
  const handleDelete = async () => {
    const itemType = node.type === "folder" ? "pasta" : "nota";
    const confirmed = confirm(
      `Deletar ${itemType} "${node.noteMeta?.title || node.name.replace(/\.json$/, "")}"?`
    );
    if (confirmed) {
      try {
        await deleteItem(node.workspaceId, node.path);
      } catch (error) {
        alert(`Erro ao deletar ${itemType}`);
      }
    }
    setShowMenu(false);
  };

  // Handler: Configurar propriedades da pasta
  const handleCreateFolderConfig = async () => {
    try {
      await createDefaultFolderConfig(node.path);
      setHasFolderConfigLocal(true);
      alert("Propriedades configuradas! Agora você pode usar 'Abrir Tabela'");
    } catch (error) {
      alert(`Erro ao configurar propriedades: ${error instanceof Error ? error.message : "Erro desconhecido"}`);
    }
    setShowMenu(false);
  };

  // Render
  return (
    <div>
      {/* Item Row - Compacto */}
      <div
        className={`group flex items-center gap-0.5 py-0.5 pr-1 cursor-pointer select-none
                   ${isActive 
                     ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300" 
                     : "hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"
                   }`}
        style={{ paddingLeft: `${paddingLeft}px` }}
        onClick={handleSelect}
      >
        {/* Expand/Collapse */}
        {node.type === "folder" ? (
          <button
            onClick={handleToggle}
            className="p-0.5 text-gray-300 hover:text-gray-500 dark:hover:text-gray-500 rounded"
          >
            {isExpanded ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
          </button>
        ) : (
          <span className="w-4"></span>
        )}

        {/* Ícones Grandes como solicitado */}
        {node.type === "folder" ? (
          hasFolderConfig ? (
            <Box className="w-5 h-5 text-purple-500 flex-shrink-0" />
          ) : (
            <Folder className="w-5 h-5 text-yellow-500 flex-shrink-0" />
          )
        ) : (
          <FileText className="w-5 h-5 text-blue-400 flex-shrink-0" />
        )}

        {/* Nome */}
        {isRenaming ? (
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={handleRenameKeyDown}
            onClick={(e) => e.stopPropagation()}
            autoFocus
            className="flex-1 bg-white dark:bg-gray-800 border border-blue-400 rounded px-1 py-0
                       text-xs text-gray-900 dark:text-white outline-none min-w-0"
          />
        ) : (
          <span 
            className="flex-1 text-xs truncate select-none ml-0.5 cursor-text hover:text-gray-800 dark:hover:text-gray-200"
            onDoubleClick={(e) => {
              e.stopPropagation();
              handleStartRename();
            }}
            title="Clique duplo para renomear"
          >
            {node.type === "file" && node.noteMeta
              ? node.noteMeta.title
              : node.name}
          </span>
        )}

        {/* Menu de ações */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-0.5 text-gray-200 hover:text-gray-500 dark:hover:text-gray-500
                       opacity-0 group-hover:opacity-100 transition-opacity rounded"
          >
            <MoreVertical className="w-3 h-3" />
          </button>

          {/* Dropdown menu - Compacto */}
          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                }}
              />
              <div
                className="absolute right-0 top-full mt-0.5 w-36 bg-white dark:bg-gray-800 
                          rounded shadow border border-gray-100 dark:border-gray-700 
                          py-0.5 z-20 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                {node.type === "folder" && (
                  <>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCreateNote();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1 text-gray-700 
                               dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-left"
                    >
                      <FilePlus className="w-3 h-3 flex-shrink-0" />
                      Nova Nota
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCreateFolder();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1 text-gray-700 
                               dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-left"
                    >
                      <FolderPlus className="w-3 h-3 flex-shrink-0" />
                      Nova Pasta
                    </button>
                    {!hasFolderConfig ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCreateFolderConfig();
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1 text-purple-600 
                                 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-left"
                      >
                        <Settings className="w-3 h-3 flex-shrink-0" />
                        Configurar Propriedades
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openProjectView(node.path, node.relativePath, node.name);
                          setShowMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1 text-blue-600 
                                 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-left"
                      >
                        <LayoutGrid className="w-3 h-3 flex-shrink-0" />
                        Abrir Tabela
                      </button>
                    )}
                    <div className="border-t border-gray-100 dark:border-gray-700 my-0.5"></div>
                  </>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                    handleStartRename();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1 text-gray-700 
                           dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-left"
                >
                  <Edit3 className="w-3 h-3 flex-shrink-0" />
                  Renomear
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1 text-red-600 
                           dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 text-left"
                >
                  <Trash2 className="w-3 h-3 flex-shrink-0" />
                  Deletar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Renderização recursiva */}
      {node.type === "folder" && isExpanded && node.children && node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <FileSystemItem
              key={child.path}
              node={child}
              level={level + 1}
              folderConfigs={folderConfigs}
            />
          ))}
        </div>
      )}
    </div>
  );
});
