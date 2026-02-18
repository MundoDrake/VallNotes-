import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface FilterChipProps extends HTMLAttributes<HTMLDivElement> {
  field: string;
  operator?: string;
  value: ReactNode;
  onRemove?: () => void;
}

/**
 * VallNotes Filter Chip Component v4
 * 
 * Chips de filtros ativos na toolbar
 * Formato: "Field is Value ×"
 * 
 * @example
 * <FilterChip 
 *   field="Priority"
 *   operator="is"
 *   value={<PriorityBadge priority="urgent" />}
 *   onRemove={() => removeFilter()}
 * />
 */
export const FilterChip = forwardRef<HTMLDivElement, FilterChipProps>(
  ({ field, operator = 'is', value, onRemove, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'fc',
          className
        )}
        {...props}
      >
        <span className="fc-key">{field}</span>
        <span className="fc-op">{operator}</span>
        <span>{value}</span>
        {onRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="fc-remove"
          >
            <i className="iconoir-xmark"></i>
          </button>
        )}
      </div>
    );
  }
);

FilterChip.displayName = 'FilterChip';

export interface FilterBarProps extends HTMLAttributes<HTMLDivElement> {
  filters: Array<{
    id: string;
    field: string;
    operator?: string;
    value: ReactNode;
  }>;
  onRemoveFilter?: (id: string) => void;
  onAddFilter?: () => void;
}

/**
 * Filter Bar Component
 * 
 * Barra de filtros ativos com botão para adicionar
 * 
 * @example
 * <FilterBar
 *   filters={[
 *     { id: '1', field: 'Priority', operator: 'is', value: <PriorityBadge priority="urgent" /> },
 *     { id: '2', field: 'Status', operator: 'is', value: <StatusBadge variant="in-progress" label="In Progress" /> },
 *   ]}
 *   onRemoveFilter={(id) => removeFilter(id)}
 *   onAddFilter={() => openFilterModal()}
 * />
 */
export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(
  ({ filters, onRemoveFilter, onAddFilter, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'filter-bar',
          className
        )}
        {...props}
      >
        {filters.map((filter) => (
          <FilterChip
            key={filter.id}
            field={filter.field}
            operator={filter.operator}
            value={filter.value}
            onRemove={onRemoveFilter ? () => onRemoveFilter(filter.id) : undefined}
          />
        ))}
        {onAddFilter && (
          <button
            onClick={onAddFilter}
            className="btn-ghost btn-sm"
          >
            <i className="iconoir-plus"></i> Filtro
          </button>
        )}
      </div>
    );
  }
);

FilterBar.displayName = 'FilterBar';
