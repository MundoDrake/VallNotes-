// FilterBar component
import { useState } from "react";
import { Filter, X, ChevronDown } from "lucide-react";

interface FilterCondition {
  field: 'status' | 'priority' | 'type' | 'dueDate';
  operator: 'is' | 'isNot' | 'isEmpty' | 'isNotEmpty';
  value?: string | number;
}

interface FilterBarProps {
  onFiltersChange?: (filters: FilterCondition[]) => void;
}

const STATUS_OPTIONS = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'Review' },
  { value: 'done', label: 'Done' },
  { value: 'canceled', label: 'Canceled' },
];

export function FilterBar({ onFiltersChange }: FilterBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<FilterCondition[]>([]);

  const addFilter = () => {
    const newFilter: FilterCondition = { field: 'status', operator: 'is' };
    const newFilters = [...filters, newFilter];
    setFilters(newFilters);
    onFiltersChange?.(newFilters);
  };

  const removeFilter = (index: number) => {
    const newFilters = filters.filter((_, i) => i !== index);
    setFilters(newFilters);
    onFiltersChange?.(newFilters);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm border"
      >
        <Filter className="w-4 h-4" />
        <span>Filtrar</span>
        {filters.length > 0 && (
          <span className="bg-blue-600 text-white text-xs px-1.5 rounded-full">
            {filters.length}
          </span>
        )}
        <ChevronDown className={`w-4 h-4 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50">
          <div className="p-4">
            <div className="flex justify-between mb-4">
              <h3 className="font-semibold">Filtros</h3>
              {filters.length > 0 && (
                <button onClick={() => { setFilters([]); onFiltersChange?.([]); }}>
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {filters.map((filter, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <select value={filter.field} className="text-sm border rounded px-2 py-1">
                  <option value="status">Status</option>
                  <option value="priority">Prioridade</option>
                </select>
                <select value={filter.value} className="text-sm border rounded px-2 py-1 flex-1">
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <button onClick={() => removeFilter(index)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button onClick={addFilter} className="mt-2 text-sm text-blue-600">
              + Adicionar filtro
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export type { FilterCondition };
