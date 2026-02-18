import { useState } from 'react';
import { Plus, MoreHorizontal, LayoutGrid, Table, List, Calendar, Copy, Trash2 } from 'lucide-react';
import type { VallNotesView } from '../../types';

interface ViewTabsProps {
  views: VallNotesView[];
  activeViewId: string | null;
  onChangeView: (viewId: string) => void;
  onCreateView: () => void;
  onEditView: (view: VallNotesView) => void;
  onDuplicateView: (viewId: string) => void;
  onDeleteView: (viewId: string) => void;
  onReorderViews: (viewIds: string[]) => void;
}

const layoutIcons = {
  board: LayoutGrid,
  table: Table,
  list: List,
  calendar: Calendar,
  explorer: LayoutGrid,
};

export function ViewTabs({
  views,
  activeViewId,
  onChangeView,
  onCreateView,
  onEditView,
  onDuplicateView,
  onDeleteView,
}: ViewTabsProps) {
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  if (views.length === 0) {
    return (
      <button
        onClick={onCreateView}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 
                   hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
      >
        <Plus className="w-4 h-4" />
        Criar View
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {views.map((view) => {
        const Icon = layoutIcons[view.layout] || LayoutGrid;
        const isActive = view.id === activeViewId;
        const isMenuOpen = menuOpen === view.id;

        return (
          <div key={view.id} className="relative">
            <button
              onClick={() => onChangeView(view.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors
                ${isActive 
                  ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm border border-gray-200 dark:border-gray-700' 
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="max-w-[120px] truncate">{view.name}</span>
              
              {isActive && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(isMenuOpen ? null : view.id);
                  }}
                  className="ml-1 p-0.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      setMenuOpen(isMenuOpen ? null : view.id);
                    }
                  }}
                >
                  <MoreHorizontal className="w-3 h-3" />
                </span>
              )}
            </button>

            {/* Menu de contexto */}
            {isMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenuOpen(null)}
                />
                <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-gray-800 
                              rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 
                              py-1 z-50 text-sm">
                  <button
                    onClick={() => {
                      onEditView(view);
                      setMenuOpen(null);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 
                             dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <Table className="w-4 h-4" />
                    Editar View
                  </button>
                  <button
                    onClick={() => {
                      onDuplicateView(view.id);
                      setMenuOpen(null);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 
                             dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <Copy className="w-4 h-4" />
                    Duplicar
                  </button>
                  {views.length > 1 && (
                    <>
                      <div className="border-t border-gray-200 dark:border-gray-700 my-1" />
                      <button
                        onClick={() => {
                          onDeleteView(view.id);
                          setMenuOpen(null);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-red-600 
                                 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                        Deletar
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}

      {/* Botão de criar nova view */}
      <button
        onClick={onCreateView}
        className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-500 
                 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 
                 dark:hover:bg-gray-800 rounded-lg transition-colors ml-1"
        title="Criar nova view"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

/**
 * Botão de layout simples (para toolbar)
 */
export function LayoutToggle({
  layout,
  onChange,
}: {
  layout: 'board' | 'table' | 'list';
  onChange: (layout: 'board' | 'table' | 'list') => void;
}) {
  const layouts: Array<{ id: 'board' | 'table' | 'list'; icon: typeof LayoutGrid; label: string }> = [
    { id: 'board', icon: LayoutGrid, label: 'Board' },
    { id: 'table', icon: Table, label: 'Table' },
    { id: 'list', icon: List, label: 'List' },
  ];

  return (
    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
      {layouts.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors
            ${layout === id 
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' 
              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          title={label}
        >
          <Icon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
