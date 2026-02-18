import { useState } from 'react';
import { Plus, Calendar, Clock, CheckCircle, Trash } from 'iconoir-react';
import { useCycles, useCreateCycle, useDeleteCycle, useActiveCycle } from '../../hooks/useCycles';
import type { Cycle } from '../../services/cycleApi';

interface CycleManagerProps {
  projectId: string;
  selectedCycleId?: string | null;
  onSelectCycle?: (cycleId: string | null) => void;
}

export function CycleManager({ projectId, selectedCycleId, onSelectCycle }: CycleManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCycleName, setNewCycleName] = useState('');
  const [newCycleDescription, setNewCycleDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const { data: cycles, isLoading } = useCycles(projectId);
  const activeCycle = useActiveCycle(projectId);
  const createCycle = useCreateCycle();
  const deleteCycle = useDeleteCycle();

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
      if (selectedCycleId === cycleId) {
        onSelectCycle?.(null);
      }
    }
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return 'No date';
    return new Date(timestamp).toLocaleDateString('pt-BR');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <Clock className="w-4 h-4 text-green-400" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-blue-400" />;
      default:
        return <Calendar className="w-4 h-4 text-gray-400" />;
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
          <Calendar className="w-4 h-4 text-[#737373]" />
          <h3 className="text-sm font-medium text-white">Cycles</h3>
          <span className="text-xs text-[#737373] bg-[#1a1a1a] px-2 py-0.5 rounded-full">
            {cycles?.length || 0}
          </span>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="p-1 text-[#737373] hover:text-white rounded transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Active Cycle Banner */}
      {activeCycle && (
        <div className="mx-3 mt-2 p-2 bg-green-500/10 border border-green-500/30 rounded-md">
          <div className="flex items-center gap-2 text-xs">
            <Clock className="w-3.5 h-3.5 text-green-400" />
            <span className="text-green-400 font-medium">Active</span>
            <span className="text-[#a3a3a3]">{activeCycle.name}</span>
          </div>
          <div className="text-xs text-[#737373] mt-1">
            {formatDate(activeCycle.start_date)} - {formatDate(activeCycle.end_date)}
          </div>
        </div>
      )}

      {/* Create Form */}
      {showCreateForm && (
        <form onSubmit={handleCreateCycle} className="p-3 border-b border-[#262626] space-y-2">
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
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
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
              disabled={!newCycleName.trim() || createCycle.isPending}
              className="flex-1 px-3 py-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors"
            >
              {createCycle.isPending ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      )}

      {/* Cycle List */}
      <div className="max-h-48 overflow-y-auto">
        {/* All Issues Option */}
        <button
          onClick={() => onSelectCycle?.(null)}
          className={`w-full flex items-center gap-3 px-3 py-2 text-left text-sm transition-colors ${
            !selectedCycleId
              ? 'bg-blue-600/20 text-blue-400'
              : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span className="flex-1">All Cycles</span>
        </button>

        {/* Cycles */}
        {cycles?.map((cycle: Cycle) => (
          <div
            key={cycle.id}
            className={`group flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
              selectedCycleId === cycle.id
                ? 'bg-blue-600/20 text-blue-400'
                : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            <button
              onClick={() => onSelectCycle?.(cycle.id)}
              className="flex-1 flex items-center gap-2 text-left"
            >
              {getStatusIcon(cycle.status)}
              <div className="flex-1 min-w-0">
                <div className="truncate">{cycle.name}</div>
                <div className="text-xs text-[#737373]">
                  {formatDate(cycle.start_date)} - {formatDate(cycle.end_date)}
                </div>
              </div>
            </button>
            <button
              onClick={() => handleDeleteCycle(cycle.id)}
              className="opacity-0 group-hover:opacity-100 p-1 text-[#737373] hover:text-red-400 transition-opacity"
            >
              <Trash className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {cycles?.length === 0 && !showCreateForm && (
          <div className="p-4 text-center text-[#737373] text-sm">
            <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No cycles yet</p>
            <p className="text-xs mt-1">Create cycles to plan your sprints</p>
          </div>
        )}
      </div>
    </div>
  );
}