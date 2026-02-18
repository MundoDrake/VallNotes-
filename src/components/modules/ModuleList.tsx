import { useState } from 'react';
import { Plus, Group, MoreHoriz, Trash, EditPencil } from 'iconoir-react';
import { useModules, useCreateModule, useDeleteModule, useUpdateModule } from '../../hooks/useModules';
import type { Module } from '../../services/moduleApi';

interface ModuleListProps {
  projectId: string;
}

export function ModuleList({ projectId }: ModuleListProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newModuleName, setNewModuleName] = useState('');
  const [newModuleDescription, setNewModuleDescription] = useState('');
  const [editingModule, setEditingModule] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  
  const { data: modules, isLoading } = useModules(projectId);
  const createModule = useCreateModule();
  const deleteModule = useDeleteModule();
  const updateModule = useUpdateModule();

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
    }
  };

  const handleStartEdit = (module: Module) => {
    setEditingModule(module.id);
    setEditName(module.name);
    setEditDescription(module.description || '');
  };

  const handleSaveEdit = async (moduleId: string) => {
    await updateModule.mutateAsync({
      id: moduleId,
      dto: {
        name: editName,
        description: editDescription || undefined,
      },
    });
    setEditingModule(null);
  };

  const handleCancelEdit = () => {
    setEditingModule(null);
    setEditName('');
    setEditDescription('');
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
            Organize your work into modules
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((module: Module) => (
            <div
              key={module.id}
              className="group bg-[#141414] border border-[#262626] hover:border-[#404040] rounded-lg p-4 transition-all"
            >
              {editingModule === module.id ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Description..."
                    className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm placeholder-[#525252] focus:outline-none focus:border-blue-500"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSaveEdit(module.id)}
                      className="flex-1 px-3 py-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                    >
                      Save
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="flex-1 px-3 py-1.5 text-xs text-[#737373] hover:text-white bg-[#1a1a1a] rounded transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ 
                          backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][module.name.length % 5],
                          opacity: 0.2 
                        }}
                      >
                        <Group className="w-5 h-5" style={{ 
                          color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][module.name.length % 5]
                        }} />
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-white">{module.name}</h3>
                        {module.description && (
                          <p className="text-xs text-[#737373] mt-0.5">{module.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleStartEdit(module)}
                        className="p-1.5 text-[#737373] hover:text-white rounded transition-colors"
                      >
                        <EditPencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteModule(module.id)}
                        className="p-1.5 text-[#737373] hover:text-red-400 rounded transition-colors"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#262626]">
                    <div className="flex items-center justify-between text-xs text-[#737373]">
                      <span>Created {new Date(module.created_at).toLocaleDateString('pt-BR')}</span>
                      <MoreHoriz className="w-4 h-4" />
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-[#737373]">
          <Group className="w-16 h-16 mb-4 opacity-30" />
          <p className="text-lg">No modules yet</p>
          <p className="text-sm mt-1">Create modules to organize your work</p>
        </div>
      )}
    </div>
  );
}