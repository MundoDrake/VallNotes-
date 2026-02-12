import { useState, useCallback, useRef } from "react";
import { ChevronDown, ChevronRight, Folder, MoreVertical, FolderPlus, FileText, Trash2, Edit3 } from "lucide-react";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useClickOutside } from "../../hooks";
import type { Workspace } from "../../types";
import { FileSystemItem } from "./FileSystemItem";

interface WorkspaceBlockProps {
  workspace: Workspace;
  isLoading: boolean;
}

// Seletor otimizado para estrutura do workspace
const EMPTY_ARRAY: any[] = [];
const useWorkspaceStructure = (workspaceId: string) =>
  useWorkspaceStore(useCallback(state => state.workspaceStructures[workspaceId] || EMPTY_ARRAY, [workspaceId]));

export function WorkspaceBlock({ workspace, isLoading }: WorkspaceBlockProps) {
  // Store actions - estabilizados
  const createFolder = useWorkspaceStore(useCallback(state => state.createFolder, []));
  const createNote = useWorkspaceStore(useCallback(state => state.createNote, []));
  const renameWorkspace = useWorkspaceStore(useCallback(state => state.renameWorkspace, []));
  const removeWorkspace = useWorkspaceStore(useCallback(state => state.removeWorkspace, []));

  // Estrutura com seletor específico
  const structure = useWorkspaceStructure(workspace.id);

  // Local state
  const [isExpanded, setIsExpanded] = useState(true);
  const [showMenu, setShowMenu] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(workspace.name);

  // Refs
  const menuRef = useRef<HTMLDivElement>(null);
  const isEnterPressed = useRef(false); // Flag para evitar duplo submit no rename

  // Hook para fechar menu ao clicar fora
  useClickOutside(menuRef, () => setShowMenu(false), showMenu);

  // Handler: Toggle expand/collapse
  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  // Handler: Criar pasta
  const handleCreateFolder = async () => {
    const folderName = prompt("Nome da nova pasta:");
    if (folderName && folderName.trim()) {
      setIsCreatingFolder(true);
      try {
        await createFolder(workspace.id, null, folderName.trim());
        if (!isExpanded) setIsExpanded(true);
      } catch (error) {
        alert(`Erro ao criar pasta: ${error instanceof Error ? error.message : "Erro desconhecido"}`);
      } finally {
        setIsCreatingFolder(false);
      }
    }
    setShowMenu(false);
  };

  // Handler: Criar nota (rápido, sem popup)
  const handleCreateNote = async () => {
    setIsCreatingNote(true);
    try {
      // Cria nota com título padrão
      const title = "Nova Nota";
      const relativePath = await createNote(workspace.id, null, title);

      // Seleciona a nota imediatamente
      const { selectFile } = useWorkspaceStore.getState();
      selectFile(workspace.id, relativePath);
    } catch (error) {
      alert(`Erro ao criar nota: ${error instanceof Error ? error.message : "Erro desconhecido"}`);
    } finally {
      setIsCreatingNote(false);
    }
    setShowMenu(false);
  };

  // Handler: Renomear workspace
  const handleRename = async (fromBlur: boolean = false) => {
    // Se veio do onBlur e Enter foi pressionado, ignora (Enter já cuidou do submit)
    if (fromBlur && isEnterPressed.current) {
      isEnterPressed.current = false; // Reseta flag
      return;
    }
    
    if (newName.trim() && newName !== workspace.name) {
      try {
        await renameWorkspace(workspace.id, newName.trim());
      } catch (error) {
        alert("Erro ao renomear workspace");
        setNewName(workspace.name);
      }
    }
    setIsRenaming(false);
  };

  // Handler: Deletar workspace
  const handleDelete = async () => {
    const confirmed = confirm(
      `Tem certeza que deseja remover o workspace "${workspace.name}"?\n\nOs arquivos não serão deletados, apenas removidos da lista.`
    );
    if (confirmed) {
      try {
        await removeWorkspace(workspace.id);
      } catch (error) {
        alert("Erro ao remover workspace");
      }
    }
    setShowMenu(false);
  };

  return (
    <div className="mb-0.5">
      {/* Header do Workspace - Compacto */}
      <div className="px-2 py-1 flex items-center gap-1 group">
        {/* Expand/Collapse */}
        <button
          onClick={handleToggle}
          className="p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-400
                     rounded transition-colors"
        >
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Ícone de pasta - Grande como solicitado */}
        <Folder className="w-5 h-5 text-yellow-500 flex-shrink-0" />

        {/* Nome do workspace */}
        {isRenaming ? (
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={() => handleRename(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                isEnterPressed.current = true;
                handleRename(false);
              }
              if (e.key === "Escape") {
                setNewName(workspace.name);
                setIsRenaming(false);
              }
            }}
            autoFocus
            className="flex-1 bg-white dark:bg-gray-800 border border-blue-500 rounded px-1 py-0
                       text-xs text-gray-900 dark:text-white outline-none min-w-0"
            aria-label="Nome do workspace"
          />
        ) : (
          <span
            onDoubleClick={() => setIsRenaming(true)}
            className="flex-1 text-xs text-gray-700 dark:text-gray-300 truncate cursor-pointer hover:text-gray-900"
            title={workspace.name}
          >
            {workspace.name}
          </span>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-400"></div>
        )}

        {/* Menu de ações */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-0.5 text-gray-300 hover:text-gray-500 dark:hover:text-gray-400
                       opacity-0 group-hover:opacity-100 transition-opacity rounded"
            aria-label="Opções do workspace"
            title="Opções"
          >
            <MoreVertical className="w-3 h-3" />
          </button>

          {/* Dropdown menu */}
          {showMenu && (
            <div 
              ref={menuRef}
              className="absolute right-0 top-full mt-0.5 w-40 bg-white dark:bg-gray-800 
                        rounded shadow-lg border border-gray-100 dark:border-gray-700 
                        py-0.5 z-20 text-xs">
                <button
                  onClick={handleCreateNote}
                  disabled={isCreatingNote}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-gray-700 
                           dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700
                           disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {isCreatingNote ? "Criando..." : "Nova Nota"}
                </button>
                <button
                  onClick={handleCreateFolder}
                  disabled={isCreatingFolder}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-gray-700 
                           dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700
                           disabled:opacity-50"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  {isCreatingFolder ? "Criando..." : "Nova Pasta"}
                </button>
                <div className="border-t border-gray-100 dark:border-gray-700 my-0.5"></div>
                <button
                  onClick={() => {
                    setIsRenaming(true);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-gray-700 
                           dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Renomear
                </button>
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-red-600 
                           dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remover
                </button>
            </div>
          )}
        </div>
      </div>

      {/* Conteúdo do workspace */}
      {isExpanded && (
        <div className="pl-2">
          {structure.length === 0 ? (
            <div className="px-2 py-1 text-xs text-gray-300 dark:text-gray-600 italic">
              vazio
            </div>
          ) : (
            structure.map((node) => (
              <FileSystemItem
                key={node.path}
                node={node}
                level={0}
                folderConfigs={undefined}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
