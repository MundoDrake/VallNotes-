import { useState } from 'react';
import { Plus, MoreHoriz } from 'iconoir-react';
import type { Project } from '../../services/projectApi';
import type { State } from '../../services/stateApi';
import type { Issue } from '../../services/issueApi';
import { useIssueStore } from '../../stores/issueStore';
import { IssueCreateModal } from './IssueCreateModal';
import { IssueCard } from './IssueCard';
import { IssueDetail } from './IssueDetail';

interface KanbanBoardProps {
  project: Project;
  states: State[];
  issues: Issue[];
  isLoading: boolean;
  selectedModuleId?: string | null;
}

export function KanbanBoard({ project, states, issues, isLoading, selectedModuleId }: KanbanBoardProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [draggingIssueId, setDraggingIssueId] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  
  const updateIssueState = useIssueStore((state) => state.updateIssueState);

  // Group issues by state
  const issuesByState = states.map((state) => ({
    state,
    issues: issues.filter((issue) => issue.state_id === state.id),
  }));

  const handleDragStart = (issueId: string) => {
    setDraggingIssueId(issueId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, stateId: string) => {
    e.preventDefault();
    
    if (draggingIssueId && stateId) {
      // Update issue state (using a default actor ID for now)
      await updateIssueState(draggingIssueId, stateId, 'current-user');
      setDraggingIssueId(null);
    }
  };

  const handleCreateIssue = (stateId: string) => {
    setSelectedStateId(stateId);
    setShowCreateModal(true);
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-x-auto overflow-y-hidden">
      <div className="h-full flex gap-4 p-4 min-w-max">
        {issuesByState.map(({ state, issues: stateIssues }) => (
          <div
            key={state.id}
            className="w-80 flex-shrink-0 flex flex-col bg-[#141414] rounded-lg"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, state.id)}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between p-3 border-b border-[#262626]">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: state.color }}
                />
                <h3 className="text-sm font-medium text-white">{state.name}</h3>
                <span className="text-xs text-[#737373] bg-[#1a1a1a] px-2 py-0.5 rounded-full">
                  {stateIssues.length}
                </span>
              </div>
              <button className="p-1 text-[#737373] hover:text-white rounded transition-colors">
                <MoreHoriz className="w-4 h-4" />
              </button>
            </div>

            {/* Issues List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {stateIssues.map((issue) => (
                <IssueCard
                  key={issue.id}
                  issue={issue}
                  draggable
                  onDragStart={() => handleDragStart(issue.id)}
                  onClick={() => setSelectedIssue(issue)}
                />
              ))}
            </div>

            {/* Add Issue Button */}
            <div className="p-2 border-t border-[#262626]">
              <button
                onClick={() => handleCreateIssue(state.id)}
                className="w-full flex items-center justify-center gap-2 py-2 text-sm text-[#737373] hover:text-white hover:bg-[#1a1a1a] rounded transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Issue</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Issue Modal */}
      {showCreateModal && selectedStateId && (
        <IssueCreateModal
          projectId={project.id}
          stateId={selectedStateId}
          defaultModuleId={selectedModuleId}
          onClose={() => {
            setShowCreateModal(false);
            setSelectedStateId(null);
          }}
        />
      )}

      {/* Issue Detail Modal */}
      {selectedIssue && (
        <IssueDetail
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
        />
      )}
    </div>
  );
}