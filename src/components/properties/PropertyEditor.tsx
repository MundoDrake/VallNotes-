import { useState } from 'react';
import { Plus, X, GripVertical, Trash2 } from 'lucide-react';
import type { VallNotesProperty } from '../../types';
import { getColorClasses } from '../../utils/propertyColors';

interface PropertyEditorProps {
  properties: VallNotesProperty[];
  onChange: (properties: VallNotesProperty[]) => void;
}

type PropertyType = 'select' | 'multi_select' | 'text' | 'number' | 'date' | 'checkbox' | 'url';

const propertyTypes: { value: PropertyType; label: string }[] = [
  { value: 'select', label: 'Seleção' },
  { value: 'multi_select', label: 'Múltipla Seleção' },
  { value: 'text', label: 'Texto' },
  { value: 'number', label: 'Número' },
  { value: 'date', label: 'Data' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'url', label: 'URL' },
];

const defaultColors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];

export function PropertyEditor({ properties, onChange }: PropertyEditorProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newProperty, setNewProperty] = useState<Partial<VallNotesProperty>>({
    type: 'select',
    name: '',
    options: [],
  });

  const generateId = () => `prop_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  const handleAddProperty = () => {
    if (!newProperty.name?.trim()) return;

    const property: VallNotesProperty = {
      id: generateId(),
      name: newProperty.name.trim(),
      type: newProperty.type || 'select',
      options: newProperty.options || [],
    };

    onChange([...properties, property]);
    setNewProperty({ type: 'select', name: '', options: [] });
    setIsAdding(false);
  };

  const handleUpdateProperty = (id: string, updates: Partial<VallNotesProperty>) => {
    onChange(
      properties.map(p => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  const handleDeleteProperty = (id: string) => {
    if (confirm('Tem certeza que deseja remover esta propriedade?')) {
      onChange(properties.filter(p => p.id !== id));
    }
  };

  const addOption = (propertyId: string) => {
    const property = properties.find(p => p.id === propertyId);
    if (!property) return;

    const newOption = {
      value: `opt_${Date.now()}`,
      label: `Opção ${(property.options?.length || 0) + 1}`,
      color: defaultColors[(property.options?.length || 0) % defaultColors.length],
    };

    handleUpdateProperty(propertyId, {
      options: [...(property.options || []), newOption],
    });
  };

  const updateOption = (propertyId: string, optionValue: string, updates: Partial<{ label: string; color: string }>) => {
    const property = properties.find(p => p.id === propertyId);
    if (!property) return;

    handleUpdateProperty(propertyId, {
      options: property.options?.map(opt =>
        opt.value === optionValue ? { ...opt, ...updates } : opt
      ),
    });
  };

  const removeOption = (propertyId: string, optionValue: string) => {
    const property = properties.find(p => p.id === propertyId);
    if (!property) return;

    handleUpdateProperty(propertyId, {
      options: property.options?.filter(opt => opt.value !== optionValue),
    });
  };

  return (
    <div className="space-y-4">
      {/* Lista de propriedades */}
      <div className="space-y-2">
        {properties.map((property) => (
          <div
            key={property.id}
            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
          >
            {/* Header da propriedade */}
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-700">
              <GripVertical className="w-4 h-4 text-gray-400 cursor-move" />
              
              <input
                type="text"
                value={property.name}
                onChange={(e) => handleUpdateProperty(property.id, { name: e.target.value })}
                className="flex-1 bg-transparent text-sm font-medium text-gray-900 dark:text-white focus:outline-none"
              />
              
              <select
                value={property.type}
                onChange={(e) => handleUpdateProperty(property.id, { type: e.target.value as PropertyType })}
                className="text-xs bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded px-2 py-1"
              >
                {propertyTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
              
              <button
                onClick={() => handleDeleteProperty(property.id)}
                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Opções (para select/multi_select) */}
            {(property.type === 'select' || property.type === 'multi_select') && (
              <div className="p-3 space-y-2">
                <div className="text-xs text-gray-500 dark:text-gray-400">Opções:</div>
                <div className="flex flex-wrap gap-2">
                  {property.options?.map((option) => {
                    const colors = getColorClasses(option.color);
                    return (
                      <div
                        key={option.value}
                        className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${colors.bg} ${colors.text} ${colors.border} border`}
                      >
                        <input
                          type="text"
                          value={option.label}
                          onChange={(e) => updateOption(property.id, option.value, { label: e.target.value })}
                          className="bg-transparent min-w-[60px] focus:outline-none"
                          style={{ width: `${option.label.length * 8 + 10}px` }}
                        />
                        <input
                          type="color"
                          value={option.color || '#64748b'}
                          onChange={(e) => updateOption(property.id, option.value, { color: e.target.value })}
                          className="w-4 h-4 rounded cursor-pointer"
                        />
                        <button
                          onClick={() => removeOption(property.id, option.value)}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    onClick={() => addOption(property.id)}
                    className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full border border-dashed border-blue-300 dark:border-blue-700 transition-colors"
                  >
                    + Nova opção
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Adicionar nova propriedade */}
      {!isAdding ? (
        <button
          onClick={() => setIsAdding(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-dashed border-blue-300 dark:border-blue-700 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Adicionar propriedade
        </button>
      ) : (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newProperty.name || ''}
              onChange={(e) => setNewProperty({ ...newProperty, name: e.target.value })}
              placeholder="Nome da propriedade"
              className="flex-1 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <select
              value={newProperty.type}
              onChange={(e) => setNewProperty({ ...newProperty, type: e.target.value as PropertyType })}
              className="px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {propertyTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          {(newProperty.type === 'select' || newProperty.type === 'multi_select') && (
            <div className="text-xs text-gray-500">
              Opções podem ser adicionadas após criar a propriedade
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setIsAdding(false);
                setNewProperty({ type: 'select', name: '', options: [] });
              }}
              className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddProperty}
              disabled={!newProperty.name?.trim()}
              className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded transition-colors"
            >
              Adicionar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
