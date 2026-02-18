import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type PriorityLevel = 'urgent' | 'high' | 'medium' | 'low' | 'none';

export interface PriorityBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  priority: PriorityLevel;
  showIcon?: boolean;
}

/**
 * VallNotes Priority Badge Component v4
 * 
 * Badges de prioridade com ícones Iconoir
 * 
 * Regras de cores (verificadas no gráfico de analytics):
 * - Urgent: vermelho #e55353
 * - High: laranja #f97316 (NÃO âmbar)
 * - Medium: azul #3b82f6
 * - Low: verde #22c55e (NÃO azul)
 * 
 * @example
 * <PriorityBadge priority="urgent" />
 * <PriorityBadge priority="high" showIcon={false} />
 */
export const PriorityBadge = forwardRef<HTMLSpanElement, PriorityBadgeProps>(
  ({ priority, showIcon = true, className, children, ...props }, ref) => {
    const priorityConfig: Record<PriorityLevel, { icon: string; className: string }> = {
      urgent: { icon: 'iconoir-flash', className: 'pri-urgent' },
      high: { icon: 'iconoir-nav-arrow-up', className: 'pri-high' },
      medium: { icon: 'iconoir-nav-arrow-right', className: 'pri-medium' },
      low: { icon: 'iconoir-nav-arrow-down', className: 'pri-low' },
      none: { icon: 'iconoir-minus', className: 'pri-none' },
    };

    const config = priorityConfig[priority];
    const label = children || priority.charAt(0).toUpperCase() + priority.slice(1);

    return (
      <span
        ref={ref}
        className={cn(
          'pri',
          config.className,
          className
        )}
        {...props}
      >
        {showIcon && (
          <i className={config.icon}></i>
        )}
        <span>{label}</span>
      </span>
    );
  }
);

PriorityBadge.displayName = 'PriorityBadge';
