import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type WorkItemStatus = 'backlog' | 'todo' | 'in-progress' | 'done' | 'cancelled';

export interface StatusIconProps extends HTMLAttributes<HTMLDivElement> {
  status: WorkItemStatus;
  size?: 'sm' | 'md';
  showCheckmark?: boolean;
}

/**
 * VallNotes Status Icon Component v4
 * 
 * Ícones circulares para status de work items
 * 
 * Regras:
 * - SEMPRE usar círculos SVG, nunca dots simples (●, ○)
 * - Cada status tem estilo visual específico
 * 
 * @example
 * <StatusIcon status="backlog" />
 * <StatusIcon status="in-progress" />
 * <StatusIcon status="done" showCheckmark />
 * 
 * Status:
 * - backlog: círculo tracejado cinza
 * - todo: círculo sólido branco vazio
 * - in-progress: laranja, metade preenchida
 * - done: verde preenchido com check
 * - cancelled: fundo vermelho com X
 */
export const StatusIcon = forwardRef<HTMLDivElement, StatusIconProps>(
  ({ status, size = 'md', showCheckmark = true, className, ...props }, ref) => {
    const sizeStyles = size === 'sm' ? 'w-3 h-3 text-[6px]' : 'w-4 h-4 text-[8px]';

    const statusClasses: Record<WorkItemStatus, string> = {
      backlog: 'si-backlog',
      todo: 'si-todo',
      'in-progress': 'si-progress',
      done: 'si-done',
      cancelled: 'si-cancelled',
    };

    const getStatusContent = () => {
      switch (status) {
        case 'backlog':
          return null;
        case 'todo':
          return null;
        case 'in-progress':
          return null;
        case 'done':
          return showCheckmark ? '✓' : null;
        case 'cancelled':
          return '✕';
        default:
          return null;
      }
    };

    return (
      <div
        ref={ref}
        className={cn(
          'si',
          statusClasses[status],
          sizeStyles,
          className
        )}
        {...props}
      >
        {getStatusContent()}
      </div>
    );
  }
);

StatusIcon.displayName = 'StatusIcon';

export type BadgeVariant = 
  | 'backlog'
  | 'todo'
  | 'in-progress'
  | 'done'
  | 'cancelled'
  | 'mod-planned'
  | 'mod-backlog'
  | 'mod-progress'
  | 'mod-done';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant: BadgeVariant;
  label?: string;
}

/**
 * Status Badge Component
 * 
 * Badge de status com label (usado em filtros, dropdowns, etc.)
 * 
 * @example
 * <StatusBadge variant="in-progress" label="In Progress" />
 * <StatusBadge variant="mod-planned" label="Planejado" />
 */
export const StatusBadge = forwardRef<HTMLSpanElement, StatusBadgeProps>(
  ({ variant, label, className, ...props }, ref) => {
    const variantClasses: Record<BadgeVariant, string> = {
      backlog: 'sb-backlog',
      todo: 'sb-todo',
      'in-progress': 'sb-progress',
      done: 'sb-done',
      cancelled: 'sb-cancelled',
      'mod-planned': 'ms-planned',
      'mod-backlog': 'ms-backlog',
      'mod-progress': 'ms-progress',
      'mod-done': 'ms-done',
    };

    const workItemStatuses: BadgeVariant[] = ['backlog', 'todo', 'in-progress', 'done', 'cancelled'];
    const isWorkItem = workItemStatuses.includes(variant);

    const getIconForStatus = (status: BadgeVariant) => {
      if (!isWorkItem) return null;
      
      const statusMap: Record<string, WorkItemStatus> = {
        backlog: 'backlog',
        todo: 'todo',
        'in-progress': 'in-progress',
        done: 'done',
        cancelled: 'cancelled',
      };
      
      return (
        <StatusIcon 
          status={statusMap[status]} 
          size="sm" 
          showCheckmark={status === 'done'}
        />
      );
    };

    return (
      <span
        ref={ref}
        className={cn(
          isWorkItem ? 'sb' : 'ms',
          variantClasses[variant],
          className
        )}
        {...props}
      >
        {getIconForStatus(variant)}
        {label || variant}
      </span>
    );
  }
);

StatusBadge.displayName = 'StatusBadge';
