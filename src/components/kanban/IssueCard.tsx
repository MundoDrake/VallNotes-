import { useModules } from '../../hooks/useModules';
import type { Issue } from '../../services/issueApi';

interface IssueCardProps {
  issue: Issue;
  draggable?: boolean;
  onDragStart?: () => void;
  onClick?: () => void;
}

export function IssueCard({ issue, draggable, onDragStart, onClick }: IssueCardProps) {
  const { data: modules } = useModules(issue.project_id);
  const module = modules?.find(m => m.id === issue.module_id);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500';
      case 'high':
        return 'bg-orange-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'low':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={onClick}
      className="bg-[#1a1a1a] hover:bg-[#262626] border border-[#262626] hover:border-[#404040] rounded-lg p-3 cursor-pointer transition-all group"
    >
      {/* Issue ID and Priority */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-[#737373]">{issue.display_name}</span>
        <div
          className={`w-2 h-2 rounded-full ${getPriorityColor(issue.priority)}`}
          title={`Priority: ${issue.priority}`}
        />
      </div>

      {/* Title */}
      <h4 className="text-sm text-white font-medium mb-2 line-clamp-2">
        {issue.title}
      </h4>

      {/* Module Badge */}
      {module && (
        <div className="flex items-center gap-1.5 mb-2">
          <div
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: module.color || '#3b82f6' }}
          />
          <span className="text-xs text-[#737373] truncate">{module.name}</span>
        </div>
      )}

      {/* Footer - Assignee and Due Date */}
      <div className="flex items-center justify-between">
        {issue.assignee_id ? (
          <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white">
            {issue.assignee_id.charAt(0).toUpperCase()}
          </div>
        ) : (
          <div className="w-6 h-6 rounded-full bg-[#262626] flex items-center justify-center text-xs text-[#737373]">
            -
          </div>
        )}

        {issue.due_date && (
          <span className="text-xs text-[#737373]">
            {new Date(issue.due_date).toLocaleDateString('pt-BR')}
          </span>
        )}
      </div>
    </div>
  );
}