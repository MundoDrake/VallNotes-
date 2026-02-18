import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { WorkItemId } from './WorkItemId';
import { StatusBadge } from './StatusIcon';
import { PriorityBadge } from './PriorityBadge';
import { Button } from './Button';

export interface DetailPanelProps extends HTMLAttributes<HTMLElement> {
  id: string;
  title: string;
  status: 'backlog' | 'todo' | 'in-progress' | 'done' | 'cancelled';
  priority: 'urgent' | 'high' | 'medium' | 'low' | 'none';
  assignee?: {
    initials: string;
    name: string;
  };
  cycle?: string;
  module?: string;
  onClose?: () => void;
  onFullscreen?: () => void;
  children?: ReactNode;
}

/**
 * VallNotes Detail Panel Component v4
 * 
 * Painel de detalhes que abre à direita da lista (peek view)
 * NUNCA navega para uma nova rota
 * 
 * @example
 * <DetailPanel
 *   id="WI-18"
 *   title="Implementar sistema de ciclos"
 *   status="in-progress"
 *   priority="high"
 *   assignee={{ initials: 'VN', name: 'vitor' }}
 *   cycle="CYC-3"
 *   module="MOD-2"
 *   onClose={() => setSelectedItem(null)}
 * />
 */
export const DetailPanel = forwardRef<HTMLElement, DetailPanelProps>(
  ({ 
    id, 
    title, 
    status, 
    priority, 
    assignee,
    cycle,
    module,
    onClose,
    onFullscreen,
    children,
    className,
    ...props 
  }, ref) => {
    return (
      <aside
        ref={ref}
        className={cn(
          'detail-panel',
          className
        )}
        {...props}
      >
        {/* Header */}
        <div className="dp-header">
          <div className="dp-header-left">
            <WorkItemId id={id} variant="chip" />
            <StatusBadge variant={status} />
          </div>
          <div className="dp-header-actions">
            {onFullscreen && (
              <Button 
                variant="icon" 
                onClick={onFullscreen}
                title="Abrir em tela cheia"
              >
                <i className="iconoir-expand"></i>
              </Button>
            )}
            {onClose && (
              <Button 
                variant="icon" 
                onClick={onClose}
                title="Fechar"
              >
                <i className="iconoir-xmark"></i>
              </Button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="dp-body">
          {/* Título editável */}
          <div 
            className="dp-title" 
            contentEditable
            suppressContentEditableWarning
          >
            {title}
          </div>

          {/* Propriedades */}
          <div className="dp-props">
            <div className="dp-prop">
              <span className="dp-prop-label">Estado</span>
              <span className="dp-prop-value">
                <div className="si si-progress"></div>
                {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
              </span>
            </div>
            
            <div className="dp-prop">
              <span className="dp-prop-label">Prioridade</span>
              <span className="dp-prop-value">
                <PriorityBadge priority={priority} />
              </span>
            </div>
            
            {assignee && (
              <div className="dp-prop">
                <span className="dp-prop-label">Assignee</span>
                <span className="dp-prop-value">
                  <div className="avatar av-blue">{assignee.initials}</div>
                  {assignee.name}
                </span>
              </div>
            )}
            
            {cycle && (
              <div className="dp-prop">
                <span className="dp-prop-label">Ciclo</span>
                <span className="dp-prop-value">
                  <WorkItemId id={cycle} variant="chip" />
                  Sprint 12
                </span>
              </div>
            )}
            
            {module && (
              <div className="dp-prop">
                <span className="dp-prop-label">Módulo</span>
                <span className="dp-prop-value">
                  <WorkItemId id={module} variant="chip" />
                  Core Engine
                </span>
              </div>
            )}
          </div>

          {children}
        </div>
      </aside>
    );
  }
);

DetailPanel.displayName = 'DetailPanel';
