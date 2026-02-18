import { useState } from 'react';
import { Plus, Layers } from 'lucide-react';
import { useModules, useCreateModule } from '../../hooks/useModules';
import type { Module } from '../../services/moduleApi';
import { ModuleCard } from './ModuleCard';

interface ModuleGalleryProps {
  projectId: string;
  onSelectModule?: (moduleId: string | null) => void;
  selectedModuleId?: string | null;
}

export function ModuleGallery({ projectId, onSelectModule, selectedModuleId }: ModuleGalleryProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newModuleName, setNewModuleName] = useState('');
  const [newModuleDescription, setNewModuleDescription] = useState('');
  
  const { data: modules, isLoading } = useModules(projectId);
  const createModule = useCreateModule();

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleName.trim()) return;
    
    await createModule.mutateAsync({
      project_id: projectId,
      name: newModuleName.trim(),
      description: newModuleDescription.trim() || undefined,
    });
    
    setNewModuleName('');
    setNewModuleDescription('');
    setShowCreateForm(false);
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Modules</h2>
          <p className="text-sm text-[#737373] mt-1">
            Organize your work into functional modules
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Module
        </button>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <div className="mb-6 p-4 bg-[#141414] border border-[#262626] rounded-lg">
          <h3 className="text-sm font-medium text-white mb-3">Create New Module</h3>
          <form onSubmit={handleCreateModule} className="space-y-3">
            <input
              type="text"
              value={newModuleName}
              onChange={(e) => setNewModuleName(e.target.value)}
              placeholder="Module name..."
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm placeholder-[#525252] focus:outline-none focus:border-blue-500"
              autoFocus
            />
            <input
              type="text"
              value={newModuleDescription}
              onChange={(e) => setNewModuleDescription(e.target.value)}
              placeholder="Description (optional)..."
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm placeholder-[#525252] focus:outline-none focus:border-blue-500"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-sm text-[#a3a3a3] hover:text-white bg-[#1a1a1a] hover:bg-[#262626] rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newModuleName.trim() || createModule.isPending}
                className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors"
              >
                {createModule.isPending ? 'Creating...' : 'Create Module'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modules Grid */}
      {modules && modules.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* All Issues Card */}
          <div
            onClick={() => onSelectModule?.(null)}
            className={`bg-[#141414] border rounded-lg p-5 transition-all cursor-pointer ${
              !selectedModuleId
                ? 'border-blue-500/50 bg-blue-500/5'
                : 'border-[#262626] hover:border-[#404040]'
            }`}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#1a1a1a] flex items-center justify-center">
                <Layers className="w-5 h-5 text-[#737373]" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-white">All Issues</h3>
                <p className="text-xs text-[#737373]">View all work items</p>
              </div>
            </div>
            <p className="text-sm text-[#737373]">
              {modules.reduce((acc, m) => acc + (m as any).itemCount || 0, 0)} total items
            </p>
          </div>

          {/* Module Cards */}
          {modules.map((module: Module) => (
            <ModuleCard
              key={module.id}
              module={module}
              onClick={() => onSelectModule?.(module.id)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-[#737373]">
          <Layers className="w-16 h-16 mb-4 opacity-30" />
          <p className="text-lg">No modules yet</p>
          <p className="text-sm mt-1">Create modules to organize your work</p>
        </div>
      )}
    </div>
  );
}
