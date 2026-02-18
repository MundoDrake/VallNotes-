import { Group, Calendar, User, MoreHoriz } from 'iconoir-react';
import { useModuleStats } from '../../hooks/useModules';
import type { Module, ModuleStatus } from '../../services/moduleApi';

interface ModuleCardProps {
  module: Module;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

const statusConfig: Record<ModuleStatus, { label: string; bgColor: string; textColor: string }> = {
  planned: { label: 'Planned', bgColor: 'bg-gray-500/20', textColor: 'text-gray-400' },
  in_progress: { label: 'In Progress', bgColor: 'bg-blue-500/20', textColor: 'text-blue-400' },
  completed: { label: 'Completed', bgColor: 'bg-green-500/20', textColor: 'text-green-400' },
};

const defaultColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

function formatDate(timestamp: number | undefined): string {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

export function ModuleCard({ module, onClick, onEdit }: ModuleCardProps) {
  const { data: stats, isLoading } = useModuleStats(module.id);
  
  const color = module.color || defaultColors[module.name.length % defaultColors.length];
  const status = statusConfig[module.status as ModuleStatus] || statusConfig.planned;
  
  const progressPercentage = stats?.completion_percentage || 0;
  const totalItems = stats?.total_issues || 0;
  const completedItems = stats?.completed_issues || 0;
  
  // Calculate counts by status from the stats
  const todoCount = stats?.by_status?.unstarted || stats?.by_status?.backlog || 0;
  const inProgressCount = stats?.by_status?.started || 0;
  const doneCount = stats?.by_status?.completed || 0;

  return (
    <div 
      className="group bg-[#141414] border border-[#262626] hover:border-[#404040] rounded-lg p-5 transition-all cursor-pointer"
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${color}20` }}
          >
            <Group className="w-5 h-5" style={{ color }} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-white truncate">{module.name}</h3>
            {module.description && (
              <p className="text-xs text-[#737373] mt-0.5 line-clamp-1">{module.description}</p>
            )}
          </div>
        </div>
        
        {/* Status Badge */}
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.bgColor} ${status.textColor}`}>
          {status.label}
        </span>
      </div>

      {/* Progress Section */}
      <div className="mb-4">
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-[#262626] rounded w-3/4"></div>
            <div className="h-2 bg-[#262626] rounded"></div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white font-medium">
                {completedItems}/{totalItems} items
              </span>
              <span className="text-sm text-[#737373]">
                {Math.round(progressPercentage)}%
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${progressPercentage}%`,
                  backgroundColor: color,
                }}
              />
            </div>

            {/* Status Breakdown */}
            {totalItems > 0 && (
              <div className="flex items-center gap-4 mt-3 text-xs text-[#737373]">
                {todoCount > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-500"></span>
                    Todo: {todoCount}
                  </span>
                )}
                {inProgressCount > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
                    Progress: {inProgressCount}
                  </span>
                )}
                {doneCount > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                    Done: {doneCount}
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between pt-3 border-t border-[#262626]">
        <div className="flex items-center gap-3 text-xs text-[#737373]">
          {(module.start_date || module.end_date) && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {module.start_date && formatDate(module.start_date)}
              {module.start_date && module.end_date && ' - '}
              {module.end_date && formatDate(module.end_date)}
            </span>
          )}
          {module.lead && (
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {module.lead}
            </span>
          )}
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1.5 text-[#737373] hover:text-white rounded transition-colors"
            >
              <MoreHoriz className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
