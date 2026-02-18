import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface PropertyChipProps extends HTMLAttributes<HTMLSpanElement> {
  icon?: ReactNode;
  label: string;
  value?: string;
  onRemove?: () => void;
  isRemovable?: boolean;
  isActive?: boolean;
}

/**
 * VallNotes Property Chip Component v4
 * 
 * Chips compactos para propriedades de work items
 * Usados em modais de criação/edição e barras de propriedades
 * 
 * @example
 * <PropertyChip 
 *   icon={<i className="iconoir-list"></i>}
 *   label="Status"
 *   value="Backlog"
 * />
 * 
 * <PropertyChip 
 *   icon={<i className="iconoir-settings"></i>}
 *   label="Priority"
 *   value="High"
 *   isRemovable
 *   onRemove={() => {}}
 * />
 */
export const PropertyChip = forwardRef<HTMLSpanElement, PropertyChipProps>(
  ({ icon, label, value, onRemove, isRemovable = false, isActive = false, className, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          'prop-chip',
          isActive && 'active',
          className
        )}
        {...props}
      >
        {icon}
        <span className="flex-shrink-0">{label}</span>
        {value && (
          <span className="text-[var(--tx-1)] ml-0.5">{value}</span>
        )}
        {isRemovable && onRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="ml-1 text-[var(--tx-3)] hover:text-[var(--red)] transition-colors"
          >
            <i className="iconoir-xmark text-[10px]"></i>
          </button>
        )}
      </span>
    );
  }
);

PropertyChip.displayName = 'PropertyChip';
