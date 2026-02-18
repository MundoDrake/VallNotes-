import { useState } from 'react';
import { Xmark, Calendar, User, Clock, AlignLeft, Attachment, MessageText, Group } from 'iconoir-react';
import { Flag } from 'lucide-react';
import { useIssueStore } from '../../stores/issueStore';
import { useModules } from '../../hooks/useModules';
import { ModuleSelector } from '../modules/ModuleSelector';
import type { Issue } from '../../services/issueApi';

interface IssueDetailProps {
  issue: Issue;
  onClose: () => void;
}

export function IssueDetail({ issue, onClose }: IssueDetailProps) {
  const [title, setTitle] = useState(issue.title);
  const [description, setDescription] = useState(issue.description || '');
  const [priority, setPriority] = useState(issue.priority);
  const [moduleId, setModuleId] = useState<string | null>(issue.module_id || null);
  const [isEditing, setIsEditing] = useState(false);
  
  const updateIssue = useIssueStore((state) => state.updateIssue);
  const { data: modules } = useModules(issue.project_id);
  
  const moduleName = modules?.find(m => m.id === issue.module_id)?.name;

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'urgent': return 'text-red-500 bg-red-500/10';
      case 'high': return 'text-orange-500 bg-orange-500/10';
      case 'medium': return 'text-yellow-500 bg-yellow-500/10';
      case 'low': return 'text-blue-500 bg-blue-500/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  const getPriorityLabel = (p: string) => {
    switch (p) {
      case 'urgent': return 'Urgent';
      case 'high': return 'High';
      case 'medium': return 'Medium';
      case 'low': return 'Low';
      default: return 'No Priority';
    }
  };

  const handleSave = async () => {
    await updateIssue(issue.id, {
      title,
      description,
      priority,
      module_id: moduleId,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setTitle(issue.title);
    setDescription(issue.description || '');
    setPriority(issue.priority);
    setModuleId(issue.module_id || null);
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-[#141414] border border-[#262626] rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#262626]">
          <div className="flex items-center gap-3">
            <span className="text-[#737373] text-sm">{issue.display_name}</span>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Edit
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEditing && (
              <>
                <button
                  onClick={handleCancel}
                  className="px-3 py-1.5 text-sm text-[#a3a3a3] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-3 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded"
                >
                  Save
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-1 text-[#737373] hover:text-white rounded transition-colors"
            >
              <Xmark className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="flex">
            {/* Main Content */}
            <div className="flex-1 p-6">
              {/* Title */}
              {isEditing ? (
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xl font-semibold text-white bg-transparent border-none outline-none focus:ring-0 p-0"
                  placeholder="Issue title"
                />
              ) : (
                <h1 className="text-xl font-semibold text-white">{issue.title}</h1>
              )}

              {/* Description */}
              <div className="mt-6">
                <div className="flex items-center gap-2 text-[#a3a3a3] mb-2">
                  <AlignLeft className="w-4 h-4" />
                  <span className="text-sm">Description</span>
                </div>
                {isEditing ? (
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add a description..."
                    rows={6}
                    className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white placeholder-[#525252] focus:outline-none focus:border-blue-500 resize-none"
                  />
                ) : (
                  <div className="text-[#a3a3a3] text-sm whitespace-pre-wrap">
                    {issue.description || 'No description provided.'}
                  </div>
                )}
              </div>

              {/* Properties */}
              <div className="mt-6 grid grid-cols-2 gap-4">
                {/* Priority */}
                <div>
                  <div className="flex items-center gap-2 text-[#737373] text-xs uppercase tracking-wider mb-2">
                    <Flag className="w-3.5 h-3.5" />
                    <span>Priority</span>
                  </div>
                  {isEditing ? (
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as "none" | "low" | "medium" | "high" | "urgent")}
                      className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                    >
                      <option value="none">No Priority</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  ) : (
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${getPriorityColor(issue.priority)}`}>
                      {getPriorityLabel(issue.priority)}
                    </span>
                  )}
                </div>

                {/* Module */}
                <div>
                  <div className="flex items-center gap-2 text-[#737373] text-xs uppercase tracking-wider mb-2">
                    <Group className="w-3.5 h-3.5" />
                    <span>Module</span>
                  </div>
                  {isEditing ? (
                    <ModuleSelector
                      projectId={issue.project_id}
                      selectedModuleId={moduleId || null}
                      onChange={(newModuleId) => setModuleId(newModuleId)}
                    />
                  ) : moduleName ? (
                    <span className="text-sm text-white">{moduleName}</span>
                  ) : (
                    <span className="text-sm text-[#737373]">No Module</span>
                  )}
                </div>

                {/* Assignee */}
                <div>
                  <div className="flex items-center gap-2 text-[#737373] text-xs uppercase tracking-wider mb-2">
                    <User className="w-3.5 h-3.5" />
                    <span>Assignee</span>
                  </div>
                  {issue.assignee_id ? (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white">
                        {issue.assignee_id.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm text-white">{issue.assignee_id}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-[#737373]">Unassigned</span>
                  )}
                </div>

                {/* Due Date */}
                <div>
                  <div className="flex items-center gap-2 text-[#737373] text-xs uppercase tracking-wider mb-2">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Due Date</span>
                  </div>
                  {issue.due_date ? (
                    <span className="text-sm text-white">
                      {new Date(issue.due_date).toLocaleDateString('pt-BR')}
                    </span>
                  ) : (
                    <span className="text-sm text-[#737373]">No due date</span>
                  )}
                </div>

                {/* Created */}
                <div>
                  <div className="flex items-center gap-2 text-[#737373] text-xs uppercase tracking-wider mb-2">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Created</span>
                  </div>
                  <span className="text-sm text-[#a3a3a3]">
                    {new Date(issue.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="w-64 p-6 border-l border-[#262626] bg-[#0d0d0d]">
              <div className="space-y-6">
                {/* Actions */}
                <div>
                  <h3 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-3">
                    Actions
                  </h3>
                  <div className="space-y-2">
                    <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a] rounded transition-colors">
                      <Attachment className="w-4 h-4" />
                      <span>Attach File</span>
                    </button>
                    <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a] rounded transition-colors">
                      <MessageText className="w-4 h-4" />
                      <span>Add Comment</span>
                    </button>
                  </div>
                </div>

                {/* Meta */}
                <div>
                  <h3 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-3">
                    Metadata
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#737373]">Reporter</span>
                      <span className="text-white">{issue.reporter_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#737373]">Updated</span>
                      <span className="text-white">
                        {new Date(issue.updated_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}