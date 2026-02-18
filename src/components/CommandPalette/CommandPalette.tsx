// ============================================
// CommandPalette - Busca Global (Cmd+K)
// ============================================

import { useState, useEffect } from "react";
import { Command } from "cmdk";
import { useDebouncedSearch } from "../../hooks";
import type { Item } from "../../types";
import {
  Search,
  Page,
  CheckSquare,
  Folder,
  DatabaseScript,
  Settings,
  Home,
  Plus,
  MoonSat,
  SunLight,
  Download,
  NavArrowRight,
  Refresh,
} from "iconoir-react";

interface CommandPaletteProps {
  workspaceId: string;
  isOpen: boolean;
  onClose: () => void;
  onSelectItem?: (item: Item) => void;
  onNavigate?: (path: string) => void;
  onCreateItem?: (type: 'task' | 'file') => void;
  currentTheme?: 'light' | 'dark' | 'system';
  onToggleTheme?: () => void;
}

export function CommandPalette({
  workspaceId,
  isOpen,
  onClose,
  onSelectItem,
  onNavigate,
  onCreateItem,
  currentTheme = 'system',
  onToggleTheme,
}: CommandPaletteProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const { results, isLoading } = useDebouncedSearch(workspaceId, 150);

  // Register keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Need to handle opening from parent
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset search when opening
  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Group items by type
  const tasks = results.filter(item => item.type === 'task');
  const files = results.filter(item => item.type === 'file');
  const folders = results.filter(item => item.type === 'folder');

  // Get icon by type
  const getItemIcon = (type: string) => {
    switch (type) {
      case 'task':
        return <CheckSquare className="w-4 h-4 text-green-500" />;
      case 'folder':
        return <Folder className="w-4 h-4 text-yellow-500" />;
      case 'database':
        return <DatabaseScript className="w-4 h-4 text-purple-500" />
      default:
        return <Page className="w-4 h-4 text-blue-500" />
    }
  };

  // Format breadcrumb
  const getBreadcrumb = (item: Item) => {
    // Simplified breadcrumb - in real app would traverse parent chain
    return item.workspaceId;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Command dialog */}
      <Command
        className="relative w-full max-w-2xl bg-white dark:bg-gray-900 rounded-xl shadow-2xl 
                   border border-gray-200 dark:border-gray-700 overflow-hidden"
        label="Command Menu"
      >
        {/* Search input */}
        <div className="flex items-center border-b border-gray-200 dark:border-gray-700 px-4">
          <Search className="w-5 h-5 text-gray-400" />
          <Command.Input
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Buscar items, navegar ou executar ações..."
            className="flex-1 bg-transparent border-none outline-none px-4 py-4 
                     text-gray-900 dark:text-white placeholder-gray-400"
            autoFocus
          />
          {isLoading &&               <Refresh className="w-4 h-4 animate-spin text-gray-400" />}
          <kbd className="hidden sm:inline-block px-2 py-1 text-xs text-gray-400 
                        bg-gray-100 dark:bg-gray-800 rounded">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <Command.List className="max-h-[60vh] overflow-y-auto p-2">
          {/* Empty state */}
          {!searchQuery && results.length === 0 && (
            <Command.Empty className="py-8 text-center text-gray-500">
              Comece a digitar para buscar ou selecione uma ação abaixo
            </Command.Empty>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="py-8 flex items-center justify-center text-gray-400">
              <Refresh className="w-5 h-5 animate-spin mr-2" />
              Buscando...
            </div>
          )}

          {/* Navigation section */}
          {!searchQuery && (
            <Command.Group heading="Navegação" className="px-2 py-2">
              <Command.Item
                onSelect={() => {
                  onNavigate?.('/');
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <Home className="w-4 h-4 text-gray-500" />
                <span className="flex-1">Home</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onNavigate?.('/board');
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <CheckSquare className="w-4 h-4 text-gray-500" />
                <span className="flex-1">Quadro de Tarefas</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onNavigate?.('/table');
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <Page className="w-4 h-4 text-gray-500" />
                <span className="flex-1">Tabela de Items</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onNavigate?.('/settings');
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <Settings className="w-4 h-4 text-gray-500" />
                <span className="flex-1">Configurações</span>
              </Command.Item>
            </Command.Group>
          )}

          {/* Actions section */}
          {!searchQuery && (
            <Command.Group heading="Ações" className="px-2 py-2">
              <Command.Item
                onSelect={() => {
                  onCreateItem?.('task');
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <Plus className="w-4 h-4 text-blue-500" />
                <span className="flex-1">Criar Nova Tarefa</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onCreateItem?.('file');
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <Plus className="w-4 h-4 text-green-500" />
                <span className="flex-1">Criar Nova Nota</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onToggleTheme?.();
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                {currentTheme === 'dark' ? (
                  <SunLight className="w-4 h-4 text-yellow-500" />
                ) : (
                  <MoonSat className="w-4 h-4 text-purple-500" />
                )}
                <span className="flex-1">
                  {currentTheme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
                </span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  // Export action
                  onClose();
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                         hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
              >
                <Download className="w-4 h-4 text-gray-500" />
                <span className="flex-1">Exportar Dados</span>
                <kbd className="px-2 py-0.5 text-xs text-gray-400 bg-gray-100 rounded">
                  ⌘E
                </kbd>
              </Command.Item>
            </Command.Group>
          )}

          {/* Search results - Tasks */}
          {tasks.length > 0 && (
            <Command.Group heading="Tarefas" className="px-2 py-2">
              {tasks.map(item => (
                <Command.Item
                  key={item.id}
                  onSelect={() => {
                    onSelectItem?.(item);
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                           hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
                >
                  {getItemIcon(item.type)}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate text-gray-900 dark:text-white">
                      {item.title || 'Sem título'}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <span>{getBreadcrumb(item)}</span>
                      <NavArrowRight className="w-3 h-3" />
                      <span className="capitalize">{item.status || 'Sem status'}</span>
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Search results - Files */}
          {files.length > 0 && (
            <Command.Group heading="Notas" className="px-2 py-2">
              {files.map(item => (
                <Command.Item
                  key={item.id}
                  onSelect={() => {
                    onSelectItem?.(item);
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                           hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
                >
                  {getItemIcon(item.type)}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate text-gray-900 dark:text-white">
                      {item.title || 'Sem título'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {getBreadcrumb(item)}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Search results - Folders */}
          {folders.length > 0 && (
            <Command.Group heading="Pastas" className="px-2 py-2">
              {folders.map(item => (
                <Command.Item
                  key={item.id}
                  onSelect={() => {
                    onSelectItem?.(item);
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                           hover:bg-gray-100 dark:hover:bg-gray-800 data-[selected=true]:bg-gray-100"
                >
                  {getItemIcon(item.type)}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate text-gray-900 dark:text-white">
                      {item.title || 'Sem título'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {getBreadcrumb(item)}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-gray-200 
                      dark:border-gray-700 text-xs text-gray-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">↑</kbd>
              <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">↓</kbd>
              <span className="ml-1">navegar</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">↵</kbd>
              <span className="ml-1">selecionar</span>
            </span>
          </div>
          <span>cmdk v1.0</span>
        </div>
      </Command>
    </div>
  );
}
