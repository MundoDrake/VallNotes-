import { useState, useEffect } from 'react';
import { X, LayoutGrid, Table, List, Calendar } from 'lucide-react';
import type { VallNotesView, VallNotesProperty, FilterGroup } from '../../types';
import { FilterBuilder } from './FilterBuilder';

interface ViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (view: Omit<VallNotesView, 'id'>) => void;
  view?: VallNotesView | null;
  properties: VallNotesProperty[];
}

const layoutOptions = [
  { id: 'board' as const, name: 'Board', icon: LayoutGrid, description: 'Visualização em kanban' },
  { id: 'table' as const, name: 'Table', icon: Table, description: 'Tabela com colunas' },
  { id: 'list' as const, name: 'List', icon: List, description: 'Lista compacta' },
  { id: 'calendar' as const, name: 'Calendar', icon: Calendar, description: 'Calendário (em breve)' },
];

export function ViewModal({ isOpen, onClose, onSave, view, properties }: ViewModalProps) {
  const [name, setName] = useState('');
  const [layout, setLayout] = useState<'board' | 'table' | 'list' | 'calendar' | 'explorer'>('board');
  const [groupBy, setGroupBy] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [visibleProperties, setVisibleProperties] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterGroup | undefined>(undefined);

  const isEditing = !!view;

  useEffect(() => {
    if (view) {
      setName(view.name);
      setLayout(view.layout);
      setGroupBy(view.groupBy || '');
      setSortBy(view.sortBy || '');
      setSortDirection(view.sortDirection || 'asc');
      setVisibleProperties(view.visibleProperties || properties.map(p => p.id));
      setFilters(view.filters);
    } else {
      setName('');
      setLayout('board');
      setGroupBy('');
      setSortBy('');
      setSortDirection('asc');
      setVisibleProperties(properties.map(p => p.id));
      setFilters(undefined);
    }
  }, [view, properties, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!name.trim()) return;

    onSave({
      name: name.trim(),
      layout,
      groupBy: groupBy || undefined,
      sortBy: sortBy || undefined,
      sortDirection,
      filters,
      visibleProperties: visibleProperties.length > 0 ? visibleProperties : undefined,
    });
    onClose();
  };

  const toggleProperty = (propertyId: string) => {
    setVisibleProperties(prev => 
      prev.includes(propertyId)
        ? prev.filter(id => id !== propertyId)
        : [...prev, propertyId]
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {isEditing ? 'Editar View' : 'Criar Nova View'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Nome */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nome da View
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Board por Status"
              className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 
                       dark:border-gray-600 rounded-lg text-gray-900 dark:text-white
                       focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
            />
          </div>

          {/* Layout */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Layout
            </label>
            <div className="grid grid-cols-2 gap-2">
              {layoutOptions.map(({ id, name: label, icon: Icon, description }) => (
                <button
                  key={id}
                  onClick={() => setLayout(id)}
                  disabled={id === 'calendar'}
                  className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors
                    ${layout === id 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }
                    ${id === 'calendar' ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  <Icon className={`w-5 h-5 mt-0.5 ${layout === id ? 'text-blue-600' : 'text-gray-500'}`} />
                  <div>
                    <div className={`font-medium text-sm ${layout === id ? 'text-blue-900 dark:text-blue-100' : 'text-gray-900 dark:text-white'}`}>
                      {label}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Group By (apenas para board) */}
          {layout === 'board' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Agrupar por
              </label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 
                         dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
              >
                <option value="">Nenhum</option>
                {properties.map(prop => (
                  <option key={prop.id} value={prop.id}>
                    {prop.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sort */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Ordenar por
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 
                         dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
              >
                <option value="">Padrão</option>
                <option value="title">Título</option>
                <option value="created">Data de criação</option>
                <option value="updated">Última atualização</option>
                {properties.map(prop => (
                  <option key={prop.id} value={prop.id}>
                    {prop.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Direção
              </label>
              <select
                value={sortDirection}
                onChange={(e) => setSortDirection(e.target.value as 'asc' | 'desc')}
                className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 
                         dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
              >
                <option value="asc">Crescente</option>
                <option value="desc">Decrescente</option>
              </select>
            </div>
          </div>

          {/* Visible Properties */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Propriedades visíveis
            </label>
            <div className="flex flex-wrap gap-2">
              {properties.map(prop => (
                <button
                  key={prop.id}
                  onClick={() => toggleProperty(prop.id)}
                  className={`px-3 py-1.5 text-xs rounded-full border transition-colors
                    ${visibleProperties.includes(prop.id)
                      ? 'bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200'
                      : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400'
                    }`}
                >
                  {prop.name}
                </button>
              ))}
            </div>
          </div>

          {/* Filters */}
          <FilterBuilder
            filterGroup={filters}
            properties={properties}
            onChange={setFilters}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 
                     dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 
                     disabled:dark:bg-gray-700 text-white rounded-lg transition-colors"
          >
            {isEditing ? 'Salvar' : 'Criar View'}
          </button>
        </div>
      </div>
    </div>
  );
}
