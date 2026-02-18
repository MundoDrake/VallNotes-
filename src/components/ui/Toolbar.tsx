import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { ViewTab } from './Button';

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  showSeparator?: boolean;
}

/**
 * VallNotes Toolbar Component v4
 * 
 * Barra de ferramentas superior com tabs de visualização, filtros e ações
 * 
 * Estrutura:
 * [ view-tabs ] [ sep ] [ filter-btn ] [ spacer → ] [ btn-sec ] [ btn-sec ] [ btn-cta ]
 * 
 * Regras:
 * - Todos os elementos têm height: 30px
 * - Exatamente UM btn-cta por toolbar
 * - View tabs são ghost (sem borda)
 * 
 * @example
 * <Toolbar
 *   left={
 *     <ViewTabs
 *       views={['list', 'board', 'calendar', 'analytics', 'table']}
 *       activeView={currentView}
 *       onViewChange={setView}
 *     />
 *   }
 *   right={
 *     <>
 *       <Button variant="secondary">
 *         <i className="iconoir-settings"></i> Exibir
 *       </Button>
 *       <Button variant="secondary">
 *         <i className="iconoir-stats-report"></i> Análises
 *       </Button>
 *       <Button variant="cta">
 *         <i className="iconoir-plus"></i> Adicionar item de trabalho
 *       </Button>
 *     </>
 *   }
 * />
 */
export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(
  ({ left, center, right, showSeparator = true, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'toolbar',
          className
        )}
        {...props}
      >
        {/* Left section */}
        {left && (
          <div className="flex items-center gap-1">
            {left}
          </div>
        )}
        
        {/* Center section */}
        {center && (
          <div className="flex-1 flex items-center justify-center">
            {center}
          </div>
        )}
        
        {/* Separator */}
        {showSeparator && (left || center) && right && (
          <div className="tb-sep" />
        )}
        
        {/* Spacer pushes right content to the end */}
        {!center && right && <div className="flex-1" />}
        
        {/* Right section */}
        {right && (
          <div className="flex items-center gap-2">
            {right}
          </div>
        )}
      </div>
    );
  }
);

Toolbar.displayName = 'Toolbar';

// Toolbar Separator sub-component
export const ToolbarSeparator = () => (
  <div className="tb-sep" />
);

// ViewTabs sub-component
export interface ViewTabsProps {
  views: Array<'list' | 'board' | 'calendar' | 'analytics' | 'table'>;
  activeView: string;
  onViewChange: (view: string) => void;
}

export const ViewTabs = ({ views, activeView, onViewChange }: ViewTabsProps) => {
  const viewIcons: Record<string, string> = {
    list: 'iconoir-list',
    board: 'iconoir-view-columns-2',
    calendar: 'iconoir-calendar',
    analytics: 'iconoir-activity',
    table: 'iconoir-table-2-columns',
  };

  const viewLabels: Record<string, string> = {
    list: 'Lista',
    board: 'Kanban',
    calendar: 'Calendário',
    analytics: 'Gantt',
    table: 'Planilha',
  };

  return (
    <div className="view-tabs">
      {views.map((view) => (
        <ViewTab
          key={view}
          isActive={activeView === view}
          title={viewLabels[view]}
          onClick={() => onViewChange(view)}
        >
          <i className={viewIcons[view]}></i>
        </ViewTab>
      ))}
    </div>
  );
};
