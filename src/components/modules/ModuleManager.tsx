import { useState } from 'react';
import { Plus, Group, Trash } from 'iconoir-react';
import { useModules, useCreateModule, useDeleteModule } from '../../hooks/useModules';
import type { Module } from '../../services/moduleApi';

interface ModuleManagerProps {
  projectId: string;
  selectedModuleId?: string | null;
  onSelectModule?: (moduleId: string | null) => void;
}

export function ModuleManager({ projectId, selectedModuleId, onSelectModule }: ModuleManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newModuleName, setNewModuleName] = useState('');
  const [newModuleDescription, setNewModuleDescription] = useState('');
  
  const { data: modules, isLoading } = useModules(projectId);
  const createModule = useCreateModule();
  const deleteModule = useDeleteModule();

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

  const handleDeleteModule = async (moduleId: string) => {
    if (confirm('Are you sure you want to delete this module?')) {
      await deleteModule.mutateAsync(moduleId);
      if (selectedModuleId === moduleId) {
        onSelectModule?.(null);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-2">
          <div className="h-4 bg-[#262626] rounded w-3/4"></div>
          <div className="h-4 bg-[#262626] rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#141414] border border-[#262626] rounded-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-[#262626]">
        <div className="flex items-center gap-2">
          <Group className="w-4 h-4 text-[#737373]" />
          <h3 className="text-sm font-medium text-white">Modules</h3>
          <span className="text-xs text-[#737373] bg-[#1a1a1a] px-2 py-0.5 rounded-full">
            {modules?.length || 0}
          </span>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="p-1 text-[#737373] hover:text-white rounded transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <form onSubmit={handleCreateModule} className="p-3 border-b border-[#262626] space-y-2">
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
              className="flex-1 px-3 py-1.5 text-xs text-[#737373] hover:text-white bg-[#1a1a1a] rounded transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!newModuleName.trim() || createModule.isPending}
              className="flex-1 px-3 py-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors"
            >
              {createModule.isPending ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      )}

      {/* Module List */}
      <div className="max-h-64 overflow-y-auto">
        {/* All Issues Option */}
        <button
          onClick={() => onSelectModule?.(null)}
          className={`w-full flex items-center gap-3 px-3 py-2 text-left text-sm transition-colors ${
            !selectedModuleId
              ? 'bg-blue-600/20 text-blue-400'
              : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
          }`}
        >
          <Group className="w-4 h-4" />
          <span className="flex-1">All Issues</span>
        </button>

        {/* Modules */}
        {modules?.map((module: Module) => (
          <div
            key={module.id}
            className={`group flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
              selectedModuleId === module.id
                ? 'bg-blue-600/20 text-blue-400'
                : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            <button
              onClick={() => onSelectModule?.(module.id)}
              className="flex-1 flex items-center gap-2 text-left"
            >
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][
                    module.name.length % 5
                  ],
                }}
              />
              <span className="truncate">{module.name}</span>
            </button>
            <button
              onClick={() => handleDeleteModule(module.id)}
              className="opacity-0 group-hover:opacity-100 p-1 text-[#737373] hover:text-red-400 transition-opacity"
            >
              <Trash className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {modules?.length === 0 && !showCreateForm && (
          <div className="p-4 text-center text-[#737373] text-sm">
            <Group className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No modules yet</p>
            <p className="text-xs mt-1">Create modules to organize your issues</p>
          </div>
        )}
      </div>
    </div>
  );
}