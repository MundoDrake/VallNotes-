import { useState } from 'react';
import { Plus, Calendar, Clock, Trash, EditPencil } from 'iconoir-react';
import { useCycles, useCreateCycle, useDeleteCycle, useUpdateCycle, useActiveCycle } from '../../hooks/useCycles';
import type { Cycle } from '../../services/cycleApi';

interface CycleListProps {
  projectId: string;
}

export function CycleList({ projectId }: CycleListProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCycleName, setNewCycleName] = useState('');
  const [newCycleDescription, setNewCycleDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [editingCycle, setEditingCycle] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editStatus, setEditStatus] = useState<'upcoming' | 'active' | 'completed'>('upcoming');
  
  const { data: cycles, isLoading } = useCycles(projectId);
  const activeCycle = useActiveCycle(projectId);
  const createCycle = useCreateCycle();
  const deleteCycle = useDeleteCycle();
  const updateCycle = useUpdateCycle();

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCycleName.trim()) return;
    
    await createCycle.mutateAsync({
      project_id: projectId,
      name: newCycleName.trim(),
      description: newCycleDescription.trim() || undefined,
      start_date: startDate ? new Date(startDate).getTime() : undefined,
      end_date: endDate ? new Date(endDate).getTime() : undefined,
    });
    
    setNewCycleName('');
    setNewCycleDescription('');
    setStartDate('');
    setEndDate('');
    setShowCreateForm(false);
  };

  const handleDeleteCycle = async (cycleId: string) => {
    if (confirm('Are you sure you want to delete this cycle?')) {
      await deleteCycle.mutateAsync(cycleId);
    }
  };

  const handleStartEdit = (cycle: Cycle) => {
    setEditingCycle(cycle.id);
    setEditName(cycle.name);
    setEditDescription(cycle.description || '');
    setEditStartDate(cycle.start_date ? new Date(cycle.start_date).toISOString().split('T')[0] : '');
    setEditEndDate(cycle.end_date ? new Date(cycle.end_date).toISOString().split('T')[0] : '');
    setEditStatus(cycle.status as 'upcoming' | 'active' | 'completed');
  };

  const handleSaveEdit = async (cycleId: string) => {
    await updateCycle.mutateAsync({
      id: cycleId,
      dto: {
        name: editName,
        description: editDescription || undefined,
        start_date: editStartDate ? new Date(editStartDate).getTime() : undefined,
        end_date: editEndDate ? new Date(editEndDate).getTime() : undefined,
        status: editStatus,
      },
    });
    setEditingCycle(null);
  };

  const handleCancelEdit = () => {
    setEditingCycle(null);
    setEditName('');
    setEditDescription('');
    setEditStartDate('');
    setEditEndDate('');
    setEditStatus('upcoming');
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return 'No date';
    return new Date(timestamp).toLocaleDateString('pt-BR');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'completed': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return 'Active';
      case 'completed': return 'Completed';
      default: return 'Upcoming';
    }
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
          <h2 className="text-xl font-semibold text-white">Cycles</h2>
          <p className="text-sm text-[#737373] mt-1">
            Plan and track work in cycles
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Cycle
        </button>
      </div>

      {/* Active Cycle Banner */}
      {activeCycle && (
        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-green-400 font-medium">Active Cycle</span>
              </div>
              <h3 className="text-white font-medium">{activeCycle.name}</h3>
              <p className="text-xs text-[#737373]">
                {formatDate(activeCycle.start_date)} - {formatDate(activeCycle.end_date)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Form */}
      {showCreateForm && (
        <div className="mb-6 p-4 bg-[#141414] border border-[#262626] rounded-lg">
          <h3 className="text-sm font-medium text-white mb-3">Create New Cycle</h3>
          <form onSubmit={handleCreateCycle} className="space-y-3">
            <input
              type="text"
              value={newCycleName}
              onChange={(e) => setNewCycleName(e.target.value)}
              placeholder="Cycle name (e.g., Sprint 1)..."
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm placeholder-[#525252] focus:outline-none focus:border-blue-500"
              autoFocus
            />
            <input
              type="text"
              value={newCycleDescription}
              onChange={(e) => setNewCycleDescription(e.target.value)}
              placeholder="Description (optional)..."
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm placeholder-[#525252] focus:outline-none focus:border-blue-500"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#737373] mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-[#737373] mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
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
                disabled={!newCycleName.trim() || createCycle.isPending}
                className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors"
              >
                {createCycle.isPending ? 'Creating...' : 'Create Cycle'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cycles List */}
      {cycles && cycles.length > 0 ? (
        <div className="space-y-3">
          {cycles.map((cycle: Cycle) => (
            <div
              key={cycle.id}
              className="group bg-[#141414] border border-[#262626] hover:border-[#404040] rounded-lg p-4 transition-all"
            >
              {editingCycle === cycle.id ? (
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
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      className="px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="date"
                      value={editEndDate}
                      onChange={(e) => setEditEndDate(e.target.value)}
                      className="px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'upcoming' | 'active' | 'completed')}
                    className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSaveEdit(cycle.id)}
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
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-3 h-3 rounded-full mt-1.5 ${getStatusColor(cycle.status)}`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-white">{cycle.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          cycle.status === 'active' ? 'bg-green-500/20 text-green-400' :
                          cycle.status === 'completed' ? 'bg-blue-500/20 text-blue-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {getStatusLabel(cycle.status)}
                        </span>
                      </div>
                      {cycle.description && (
                        <p className="text-sm text-[#737373] mt-1">{cycle.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-[#737373]">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{formatDate(cycle.start_date)} - {formatDate(cycle.end_date)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleStartEdit(cycle)}
                      className="p-1.5 text-[#737373] hover:text-white rounded transition-colors"
                    >
                      <EditPencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCycle(cycle.id)}
                      className="p-1.5 text-[#737373] hover:text-red-400 rounded transition-colors"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-[#737373]">
          <Calendar className="w-16 h-16 mb-4 opacity-30" />
          <p className="text-lg">No cycles yet</p>
          <p className="text-sm mt-1">Create cycles to plan your sprints</p>
        </div>
      )}
    </div>
  );
}