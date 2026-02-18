import { forwardRef, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string | ReactNode;
  className?: string;
}

/**
 * VallNotes Toggle Component v4
 * 
 * Switch toggle para configurações
 * 
 * @example
 * <Toggle 
 *   checked={createMore} 
 *   onChange={setCreateMore}
 *   label="Criar mais"
 * />
 */
export const Toggle = forwardRef<HTMLDivElement, ToggleProps>(
  ({ checked, onChange, label, className }, ref) => {
    return (
      <label className={cn('toggle-label', className)}>
        <div 
          ref={ref}
          className={cn('toggle', checked && 'on')}
          onClick={() => onChange(!checked)}
          role="switch"
          aria-checked={checked}
        >
          <div className="toggle-knob"></div>
        </div>
        {label}
      </label>
    );
  }
);

Toggle.displayName = 'Toggle';
