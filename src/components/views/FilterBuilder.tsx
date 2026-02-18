import { useState } from 'react';
import { Plus, X, ChevronDown } from 'lucide-react';
import type { FilterCondition, FilterGroup, FilterGroupOperator, FilterOperator, VallNotesProperty } from '../../types';

interface FilterBuilderProps {
  filterGroup?: FilterGroup;
  properties: VallNotesProperty[];
  onChange: (filterGroup: FilterGroup | undefined) => void;
}

const operators: { value: FilterOperator; label: string; types: string[] }[] = [
  { value: 'equals', label: 'é', types: ['select', 'text', 'number', 'date', 'checkbox'] },
  { value: 'not_equals', label: 'não é', types: ['select', 'text', 'number', 'date'] },
  { value: 'contains', label: 'contém', types: ['text', 'multi_select'] },
  { value: 'not_contains', label: 'não contém', types: ['text', 'multi_select'] },
  { value: 'gt', label: '>', types: ['number', 'date'] },
  { value: 'gte', label: '≥', types: ['number', 'date'] },
  { value: 'lt', label: '<', types: ['number', 'date'] },
  { value: 'lte', label: '≤', types: ['number', 'date'] },
  { value: 'is_empty', label: 'está vazio', types: ['text', 'select', 'multi_select', 'date', 'number'] },
  { value: 'is_not_empty', label: 'não está vazio', types: ['text', 'select', 'multi_select', 'date', 'number'] },
];

export function FilterBuilder({ filterGroup, properties, onChange }: FilterBuilderProps) {
  const [group, setGroup] = useState<FilterGroup>(filterGroup || { operator: 'AND', conditions: [] });
  const [isExpanded, setIsExpanded] = useState(false);

  const updateGroup = (newGroup: FilterGroup) => {
    setGroup(newGroup);
    onChange(newGroup.conditions.length > 0 ? newGroup : undefined);
  };

  const addCondition = () => {
    if (properties.length === 0) return;
    
    const newCondition: FilterCondition = {
      id: `filter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      property: properties[0].id,
      operator: 'equals',
      value: '',
    };
    
    updateGroup({
      ...group,
      conditions: [...group.conditions, newCondition],
    });
  };

  const removeCondition = (conditionId: string) => {
    updateGroup({
      ...group,
      conditions: group.conditions.filter(c => c.id !== conditionId),
    });
  };

  const updateCondition = (conditionId: string, updates: Partial<FilterCondition>) => {
    updateGroup({
      ...group,
      conditions: group.conditions.map(c =>
        c.id === conditionId ? { ...c, ...updates } : c
      ),
    });
  };

  const setOperator = (operator: FilterGroupOperator) => {
    updateGroup({ ...group, operator });
  };

  const getPropertyOperators = (propertyType: string) => {
    return operators.filter(op => op.types.includes(propertyType));
  };

  const getProperty = (propertyId: string) => {
    return properties.find(p => p.id === propertyId);
  };

  const needsValue = (operator: FilterOperator) => {
    return !['is_empty', 'is_not_empty'].includes(operator);
  };

  const conditionCount = group.conditions.length;

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Filtros
          </span>
          {conditionCount > 0 && (
            <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full">
              {conditionCount} {conditionCount === 1 ? 'condição' : 'condições'}
            </span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="p-3 space-y-3">
          {group.conditions.length === 0 ? (
            <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
              Nenhum filtro adicionado
            </div>
          ) : (
            <>
              {/* Group Operator */}
              {group.conditions.length > 1 && (
                <div className="flex items-center justify-center gap-2 py-2">
                  <span className="text-xs text-gray-500">Combinar com:</span>
                  <div className="flex bg-gray-100 dark:bg-gray-800 rounded p-0.5">
                    {(['AND', 'OR'] as FilterGroupOperator[]).map((op) => (
                      <button
                        key={op}
                        onClick={() => setOperator(op)}
                        className={`px-2 py-0.5 text-xs rounded transition-colors
                          ${group.operator === op
                            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                          }`}
                      >
                        {op === 'AND' ? 'E' : 'OU'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Conditions */}
              <div className="space-y-2">
                {group.conditions.map((condition) => {
                  const property = getProperty(condition.property);
                  if (!property) return null;

                  const availableOperators = getPropertyOperators(property.type);

                  return (
                    <div
                      key={condition.id}
                      className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
                    >
                      {/* Property Select */}
                      <select
                        value={condition.property}
                        onChange={(e) => {
                          const newProp = properties.find(p => p.id === e.target.value);
                          if (newProp) {
                            const newOperators = getPropertyOperators(newProp.type);
                            updateCondition(condition.id, {
                              property: e.target.value,
                              operator: newOperators[0]?.value || 'equals',
                              value: '',
                            });
                          }
                        }}
                        className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                 border border-gray-300 dark:border-gray-600 rounded
                                 text-gray-900 dark:text-white"
                      >
                        {properties.map(prop => (
                          <option key={prop.id} value={prop.id}>{prop.name}</option>
                        ))}
                      </select>

                      {/* Operator Select */}
                      <select
                        value={condition.operator}
                        onChange={(e) => updateCondition(condition.id, { 
                          operator: e.target.value as FilterOperator,
                          value: ['is_empty', 'is_not_empty'].includes(e.target.value) ? null : condition.value
                        })}
                        className="w-24 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                 border border-gray-300 dark:border-gray-600 rounded
                                 text-gray-900 dark:text-white"
                      >
                        {availableOperators.map(op => (
                          <option key={op.value} value={op.value}>{op.label}</option>
                        ))}
                      </select>

                      {/* Value Input */}
                      {needsValue(condition.operator) && (
                        <>
                          {property.type === 'select' && property.options ? (
                            <select
                              value={String(condition.value || '')}
                              onChange={(e) => updateCondition(condition.id, { value: e.target.value })}
                              className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                       border border-gray-300 dark:border-gray-600 rounded
                                       text-gray-900 dark:text-white"
                            >
                              <option value="">Selecione...</option>
                              {property.options.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          ) : property.type === 'multi_select' && property.options ? (
                            <select
                              multiple
                              value={Array.isArray(condition.value) ? condition.value : [String(condition.value || '')]}
                              onChange={(e) => {
                                const values = Array.from(e.target.selectedOptions).map(o => o.value);
                                updateCondition(condition.id, { value: values });
                              }}
                              className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                       border border-gray-300 dark:border-gray-600 rounded
                                       text-gray-900 dark:text-white"
                            >
                              {property.options.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          ) : property.type === 'checkbox' ? (
                            <select
                              value={String(condition.value || 'true')}
                              onChange={(e) => updateCondition(condition.id, { value: e.target.value === 'true' })}
                              className="w-20 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                       border border-gray-300 dark:border-gray-600 rounded
                                       text-gray-900 dark:text-white"
                            >
                              <option value="true">Sim</option>
                              <option value="false">Não</option>
                            </select>
                          ) : property.type === 'number' ? (
                            <input
                              type="number"
                              value={String(condition.value || '')}
                              onChange={(e) => updateCondition(condition.id, { value: e.target.valueAsNumber || 0 })}
                              className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                       border border-gray-300 dark:border-gray-600 rounded
                                       text-gray-900 dark:text-white"
                              placeholder="Valor"
                            />
                          ) : property.type === 'date' ? (
                            <input
                              type="date"
                              value={String(condition.value || '')}
                              onChange={(e) => updateCondition(condition.id, { value: e.target.value })}
                              className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                       border border-gray-300 dark:border-gray-600 rounded
                                       text-gray-900 dark:text-white"
                            />
                          ) : (
                            <input
                              type="text"
                              value={String(condition.value || '')}
                              onChange={(e) => updateCondition(condition.id, { value: e.target.value })}
                              className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-gray-700 
                                       border border-gray-300 dark:border-gray-600 rounded
                                       text-gray-900 dark:text-white"
                              placeholder="Valor"
                            />
                          )}
                        </>
                      )}

                      {/* Remove Button */}
                      <button
                        onClick={() => removeCondition(condition.id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Add Button */}
          {properties.length > 0 && (
            <button
              onClick={addCondition}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 
                       text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20
                       border border-dashed border-blue-300 dark:border-blue-700 rounded-lg
                       transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar condição
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export type { FilterCondition, FilterGroup };
