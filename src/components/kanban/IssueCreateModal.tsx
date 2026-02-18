import { useState } from 'react';
import { Xmark } from 'iconoir-react';
import { useCreateIssue } from '../../hooks/useIssues';
import { useIssueStore } from '../../stores/issueStore';
import { useModules } from '../../hooks/useModules';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface IssueCreateModalProps {
  projectId: string;
  stateId: string;
  onClose: () => void;
  defaultModuleId?: string | null;
}

/**
 * Modal de criação de Issue
 * 
 * Usa o design system VallNotes com tokens vn-*
 */
export function IssueCreateModal({ projectId, stateId, onClose, defaultModuleId }: IssueCreateModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('none');
  const [moduleId, setModuleId] = useState<string | undefined>(defaultModuleId || undefined);

  const createIssue = useCreateIssue();
  const loadIssues = useIssueStore((state) => state.loadIssues);
  const { data: modules } = useModules(projectId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await createIssue.mutateAsync({
        dto: {
          project_id: projectId,
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          module_id: moduleId,
          state_id: stateId,
        },
        reporterId: 'current-user', // TODO: Get from auth
      });

      // Reload issues
      await loadIssues(projectId);
      onClose();
    } catch (error) {
      console.error('Error creating issue:', error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-vn-overlay">
      <div className="vn-modal w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-vn-border-subtle">
          <h2 className="text-[15px] font-semibold text-vn-text-1">Create Issue</h2>
          <Button
            variant="icon"
            onClick={onClose}
            className="text-vn-text-3 hover:text-vn-text-1"
          >
            <Xmark className="w-5 h-5" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm text-vn-text-2 mb-1.5">Title *</label>
            <Input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title..."
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm text-vn-text-2 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description..."
              rows={4}
              className="vn-input-desc min-h-[80px]"
            />
          </div>

          <div>
            <label className="block text-sm text-vn-text-2 mb-1.5">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2 bg-vn-bg-input border border-vn-border rounded-vn-md text-vn-text-1 focus:outline-none focus:border-vn-cta transition-colors"
            >
              <option value="none">None</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          {modules && modules.length > 0 && (
            <div>
              <label className="block text-sm text-vn-text-2 mb-1.5">Module</label>
              <select
                value={moduleId || ''}
                onChange={(e) => setModuleId(e.target.value || undefined)}
                className="w-full px-3 py-2 bg-vn-bg-input border border-vn-border rounded-vn-md text-vn-text-1 focus:outline-none focus:border-vn-cta transition-colors"
              >
                <option value="">No Module</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="cta"
              disabled={!title.trim() || createIssue.isPending}
              className="flex-1"
            >
              {createIssue.isPending ? 'Creating...' : 'Create Issue'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
