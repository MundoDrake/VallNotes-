import { useState, useMemo, memo, useCallback, useRef, useEffect } from "react";
import { ChevronRight, ChevronDown, Folder, FileText, MoreVertical, FolderPlus, FilePlus, Edit3, Trash2, Box, LayoutGrid, Settings, Layers } from "lucide-react";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useClickOutside } from "../../hooks";
import { createDefaultFolderConfig } from "../../services/folderConfig";
import { readVallNotesConfig } from "../../services/vallnotes";
import type { FileSystemNode, VallNotesConfig } from "../../types";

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
  const selectFile = useWorkspaceStore(useCallback(state => state.selectFile, []));
  const createFolderWithRename = useWorkspaceStore(useCallback(state => state.createFolderWithRename, []));
  const createNoteWithRenameAndOpen = useWorkspaceStore(useCallback(state => state.createNoteWithRenameAndOpen, []));
  const deleteItem = useWorkspaceStore(useCallback(state => state.deleteItem, []));
  const openFolder = useWorkspaceStore(useCallback(state => state.openFolder, []));
  const startRenaming = useWorkspaceStore(useCallback(state => state.startRenaming, []));
  const cancelRenaming = useWorkspaceStore(useCallback(state => state.cancelRenaming, []));
  const confirmRename = useWorkspaceStore(useCallback(state => state.confirmRename, []));

  // Valores computados com seletores específicos
  const isExpanded = useIsExpanded(node.path);
  const isActive = useIsActive(node.workspaceId, node.relativePath);
  const isRenaming = useIsRenaming(node.path);

  // Local state
  const [showMenu, setShowMenu] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  
  // Refs
  const menuRef = useRef<HTMLDivElement>(null);
  const isEnterPressed = useRef(false); // Flag para evitar duplo submit no rename
  
  // Hook para fechar menu ao clicar fora (sem overlay bloqueante)
  useClickOutside(menuRef, () => setShowMenu(false), showMenu);

  // Read folder config status from the cached flag (set by treeCrawler during scan)
  // No file I/O needed — this is instant
  const hasFolderConfig = useMemo(() => {
    if (node.type !== 'folder') return false;
    // Check parent cache first
    if (folderConfigs?.has(node.path)) {
      return folderConfigs.get(node.path)!;
    }
    // Read from the cached flag embedded by treeCrawler
    return !!(node as any)._hasFolderConfig;
  }, [node.type, node.path, folderConfigs, (node as any)._hasFolderConfig]);

  // Effect: Carrega e cacheia o VallNotes config quando detectado
  const setFolderConfig = useWorkspaceStore(useCallback(state => state.setFolderConfig, []));
  const getFolderConfig = useWorkspaceStore(useCallback(state => state.getFolderConfig, []));
  
  useEffect(() => {
    // Só carrega se é pasta, tem config, e ainda não está no cache
    if (node.type === 'folder' && hasFolderConfig && !getFolderConfig(node.path)) {
      // Carrega config em background e salva no cache
      readVallNotesConfig(node.path).then((config: VallNotesConfig | null) => {
        if (config) {
          setFolderConfig(node.path, config);
          console.log('[FileSystemItem] VallNotes config cached:', node.path, config.type);
        }
      }).catch((err: Error) => {
        console.error('[FileSystemItem] Error caching folder config:', err);
      });
    }
  }, [node.type, node.path, hasFolderConfig, getFolderConfig, setFolderConfig]);

  // Indentação reduzida para sidebar compacta
  const paddingLeft = level * 8 + 4;

  // Children memoizados - recriados apenas quando paths mudam (não por referência do array)
  const memoizedChildren = useMemo(() => {
    if (node.type !== "folder" || !isExpanded || !node.children || node.children.length === 0) {
      return null;
    }

    return (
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
    );
  }, [
    node.type,
    isExpanded,
    // Usa string de paths como dependência em vez da referência do array
    node.children?.map(c => `${c.path}:${c.name}:${c.noteMeta?.updatedAt || ''}`).join('|'),
    level,
    folderConfigs
  ]);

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

    console.log("[FileSystemItem] Selecionado:", node.name, node.type, node.relativePath);

    if (node.type === "file") {
      selectFile(node.workspaceId, node.relativePath);
    } else {
      // Pasta - abre em uma única ação (combina navegação + expansão)
      const vallConfig = getFolderConfig(node.path);
      const isProject = vallConfig?.type === 'project' || vallConfig?.type === 'space';
      openFolder(node.path, node.relativePath, node.name, isProject);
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
  const handleRenameSubmit = (fromBlur: boolean = false) => {
    // Se veio do onBlur e Enter foi pressionado, ignora (Enter já cuidou do submit)
    if (fromBlur && isEnterPressed.current) {
      isEnterPressed.current = false; // Reseta flag
      return;
    }
    console.log("[FileSystemItem] Submitting rename:", renameValue);
    confirmRename(renameValue);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Prevent default behavior
      e.stopPropagation();
      isEnterPressed.current = true; // Marca que Enter foi pressionado
      handleRenameSubmit(false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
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
        console.error("Erro ao deletar:", error);
        alert(`Erro ao deletar ${itemType}`);
      }
    }
    setShowMenu(false);
  };

  const scanWorkspace = useWorkspaceStore(useCallback(state => state.scanWorkspace, []));

  // Handler: Configurar propriedades da pasta
  const handleCreateFolderConfig = async () => {
    try {
      await createDefaultFolderConfig(node.path);
      // Trigger scan to detect the new config file and update _hasFolderConfig in DB/Tree
      await scanWorkspace(node.workspaceId);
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

        {/* Ícones baseados no tipo VallNotes */}
        {(() => {
          const vallConfig = getFolderConfig(node.path);
          if (node.type === "folder") {
            if (vallConfig?.type === 'space') {
              return <Layers className="w-5 h-5 text-indigo-500 flex-shrink-0" />;
            } else if (vallConfig?.type === 'project') {
              return <Box className="w-5 h-5 text-purple-500 flex-shrink-0" />;
            } else {
              return <Folder className="w-5 h-5 text-yellow-500 flex-shrink-0" />;
            }
          }
          return <FileText className="w-5 h-5 text-blue-400 flex-shrink-0" />;
        })()}

        {/* Nome */}
        {isRenaming ? (
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={() => handleRenameSubmit(true)}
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
            <div
              ref={menuRef}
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
                          // Força abrir como tabela (mesmo sem folder-config.json)
                          openFolder(node.path, node.relativePath, node.name, true);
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
          )}
        </div>
      </div>

      {/* Renderização recursiva - memoizada por paths dos filhos */}
      {memoizedChildren}
    </div>
  );
}, areEqual);

// Comparador customizado para React.memo - evita re-render desnecessária
function areEqual(prevProps: FileSystemItemProps, nextProps: FileSystemItemProps): boolean {
  // Compara propriedades básicas
  if (prevProps.level !== nextProps.level) return false;
  if (prevProps.node.id !== nextProps.node.id) return false;
  if (prevProps.node.name !== nextProps.node.name) return false;
  if (prevProps.node.type !== nextProps.node.type) return false;
  
  // Compara children por quantidade e paths (não por referência do array)
  const prevChildren = prevProps.node.children || [];
  const nextChildren = nextProps.node.children || [];
  if (prevChildren.length !== nextChildren.length) return false;
  
  // Verifica se algum path ou nome mudou
  for (let i = 0; i < prevChildren.length; i++) {
    if (prevChildren[i].path !== nextChildren[i].path) return false;
    if (prevChildren[i].name !== nextChildren[i].name) return false;
    // Para arquivos, compara também o updatedAt do noteMeta
    if (prevChildren[i].noteMeta?.updatedAt !== nextChildren[i].noteMeta?.updatedAt) return false;
  }
  
  return true;
}
