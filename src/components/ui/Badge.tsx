import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type BadgeVariant = 
  | 'default'
  | 'backlog'
  | 'todo'
  | 'in-progress'
  | 'done'
  | 'cancelled'
  | 'mod-planejado'
  | 'mod-backlog'
  | 'mod-andamento'
  | 'mod-concluido'
  | 'priority-urgent'
  | 'priority-high'
  | 'priority-medium'
  | 'priority-low'
  | 'priority-none';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

/**
 * VallNotes Badge Component
 * 
 * Badges para status de work items, módulos e prioridades
 * Segue o design system do Plane.so
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'sm', children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center gap-1 font-medium whitespace-nowrap';
    
    const sizeStyles = {
      sm: 'text-[11px] py-0.5 px-2 rounded-vn-full',
      md: 'text-xs py-1 px-2.5 rounded-vn-full',
    };

    const variants: Record<BadgeVariant, string> = {
      // Status de Work Item
      'default': 'bg-vn-bg-tertiary text-vn-text-2 border border-vn-border',
      'backlog': 'bg-vn-status-backlog/10 text-vn-status-backlog border border-vn-status-backlog/30',
      'todo': 'bg-vn-bg-card text-vn-text-2 border border-vn-border',
      'in-progress': 'bg-vn-status-progress/10 text-vn-status-progress border border-vn-status-progress/30',
      'done': 'bg-vn-status-done/10 text-vn-status-done border border-vn-status-done/30',
      'cancelled': 'bg-vn-status-cancelled/10 text-vn-status-cancelled border border-vn-status-cancelled/30',
      
      // Status de Módulo
      'mod-planejado': 'bg-vn-mod-planejado/10 text-vn-mod-planejado border border-vn-mod-planejado/30 rounded-vn-sm',
      'mod-backlog': 'bg-gray-500/10 text-gray-400 border border-gray-500/30 rounded-vn-sm',
      'mod-andamento': 'bg-vn-mod-andamento/10 text-vn-mod-andamento border border-vn-mod-andamento/30 rounded-vn-sm',
      'mod-concluido': 'bg-vn-mod-concluido/10 text-vn-mod-concluido border border-vn-mod-concluido/30 rounded-vn-sm',
      
      // Prioridade
      'priority-urgent': 'bg-vn-priority-urgent/10 text-vn-priority-urgent',
      'priority-high': 'bg-vn-priority-high/10 text-vn-priority-high',
      'priority-medium': 'bg-vn-priority-medium/10 text-vn-priority-medium',
      'priority-low': 'bg-vn-priority-low/10 text-vn-priority-low',
      'priority-none': 'bg-vn-priority-none/10 text-vn-priority-none',
    };

    return (
      <span
        ref={ref}
        className={cn(
          baseStyles,
          sizeStyles[size],
          variants[variant],
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
