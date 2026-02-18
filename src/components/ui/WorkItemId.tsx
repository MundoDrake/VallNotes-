import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface WorkItemIdProps extends HTMLAttributes<HTMLSpanElement> {
  id: string;
  variant?: 'inline' | 'chip';
}

/**
 * VallNotes Work Item ID Component v4
 * 
 * IDs de work items no formato WI-42, PRJ-1, MOD-7, etc.
 * 
 * Regras:
 * - inline (padrão): texto muted sem fundo, para listas e kanban
 * - chip: com fundo sutil, para detail panels e filtros
 * 
 * Prefixos:
 * - Work Item: WI-
 * - Projeto: PRJ-
 * - Módulo: MOD-
 * - Ciclo: CYC-
 * - Visualização: VW-
 * - Página: PG-
 * - Epic: EPIC-
 * 
 * @example
 * // Na lista/kanban: sem fundo
 * <WorkItemId id="WI-42" />
 * 
 * // No detail panel: com fundo
 * <WorkItemId id="WI-42" variant="chip" />
 */
export const WorkItemId = forwardRef<HTMLSpanElement, WorkItemIdProps>(
  ({ id, variant = 'inline', className, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          variant === 'chip' ? 'wi-id-chip' : 'wi-id',
          className
        )}
        {...props}
      >
        {id}
      </span>
    );
  }
);

WorkItemId.displayName = 'WorkItemId';
