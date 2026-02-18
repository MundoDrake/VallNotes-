import { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  icon?: string; // Iconoir class name
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * VallNotes Empty State Component v4
 * 
 * Estado vazio com ícone Iconoir, título, descrição e ação opcional
 * 
 * Regras:
 * - Ícone sempre Iconoir (nunca emoji)
 * - Título em tx-1, descrição em tx-3
 * - CTA como btn-cta se houver ação
 * 
 * @example
 * <EmptyState
 *   icon="iconoir-refresh-circle"
 *   title="Nenhum ciclo ativo"
 *   description="Um ciclo ativo inclui qualquer período que abranja a data de hoje."
 *   action={<Button variant="cta"><i className="iconoir-plus"></i> Adicionar ciclo</Button>}
 * />
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'empty-state',
        className
      )}
    >
      {icon && (
        <div className="empty-icon">
          <i className={icon}></i>
        </div>
      )}
      <div className="empty-title">{title}</div>
      {description && (
        <div className="empty-desc">{description}</div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
