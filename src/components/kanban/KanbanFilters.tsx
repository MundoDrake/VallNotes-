import { useState, useMemo } from 'react';
import { Search, Xmark, FilterList, ControlSlider, Group } from 'iconoir-react';
import { useModules } from '../../hooks/useModules';
import type { Issue } from '../../services/issueApi';

interface KanbanFiltersProps {
  issues: Issue[];
  projectId: string;
  onSearch: (query: string) => void;
  onFilterPriority: (priorities: string[]) => void;
  onFilterModule: (moduleIds: string[]) => void;
}

export function KanbanFilters({ issues, projectId, onSearch, onFilterPriority, onFilterModule }: KanbanFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  
  const { data: modules } = useModules(projectId);

  // Get unique assignees from issues
  const assignees = useMemo(() => {
    const uniqueAssignees = new Set<string>();
    issues.forEach((i: Issue) => {
      if (i.assignee_id) uniqueAssignees.add(i.assignee_id);
    });
    return Array.from(uniqueAssignees);
  }, [issues]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const togglePriority = (priority: string) => {
    const newPriorities = selectedPriorities.includes(priority)
      ? selectedPriorities.filter((p: string) => p !== priority)
      : [...selectedPriorities, priority];
    setSelectedPriorities(newPriorities);
    onFilterPriority(newPriorities);
  };

  const toggleModule = (moduleId: string) => {
    const newModules = selectedModules.includes(moduleId)
      ? selectedModules.filter((m: string) => m !== moduleId)
      : [...selectedModules, moduleId];
    setSelectedModules(newModules);
    onFilterModule(newModules);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedPriorities([]);
    setSelectedModules([]);
    onSearch('');
    onFilterPriority([]);
    onFilterModule([]);
  };

  const hasActiveFilters = searchQuery || selectedPriorities.length > 0 || selectedModules.length > 0;

  return (
    <div className="flex items-center gap-3">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search issues..."
          className="w-64 pl-9 pr-9 py-2 bg-[#0d0d0d] border border-[#262626] rounded-md text-white text-sm placeholder-[#525252] focus:outline-none focus:border-blue-500"
        />
        {searchQuery && (
          <button
            onClick={() => handleSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-white"
          >
            <Xmark className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter Toggle */}
      <button
        onClick={() => setShowFilters(!showFilters)}
        className={`flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
          showFilters || hasActiveFilters
            ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
            : 'text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]'
        }`}
      >
        <FilterList className="w-4 h-4" />
        <span>Filters</span>
        {hasActiveFilters && (
          <span className="ml-1 px-1.5 py-0.5 text-xs bg-blue-600 text-white rounded-full">
            {selectedPriorities.length + (searchQuery ? 1 : 0)}
          </span>
        )}
      </button>

      {/* Filters Panel */}
      {showFilters && (
        <div className="absolute top-14 left-4 right-4 bg-[#141414] border border-[#262626] rounded-lg p-4 z-20 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-white flex items-center gap-2">
              <ControlSlider className="w-4 h-4" />
              Filters
            </h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-[#737373] hover:text-white flex items-center gap-1"
              >
                <Xmark className="w-3 h-3" />
                Clear all
              </button>
            )}
          </div>

          {/* Priority Filters */}
          <div className="mb-4">
            <h4 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-2">
              Priority
            </h4>
            <div className="flex flex-wrap gap-2">
              {['urgent', 'high', 'medium', 'low', 'none'].map((priority) => (
                <button
                  key={priority}
                  onClick={() => togglePriority(priority)}
                  className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                    selectedPriorities.includes(priority)
                      ? 'bg-blue-600/20 border-blue-600 text-blue-400'
                      : 'bg-[#0d0d0d] border-[#262626] text-[#a3a3a3] hover:border-[#404040]'
                  }`}
                >
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Module Filters */}
          {modules && modules.length > 0 && (
            <div className="mb-4">
              <h4 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-2">
                <Group className="w-3 h-3 inline mr-1" />
                Modules
              </h4>
              <div className="flex flex-wrap gap-2">
                {modules.map((module) => (
                  <button
                    key={module.id}
                    onClick={() => toggleModule(module.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-full border transition-colors ${
                      selectedModules.includes(module.id)
                        ? 'bg-blue-600/20 border-blue-600 text-blue-400'
                        : 'bg-[#0d0d0d] border-[#262626] text-[#a3a3a3] hover:border-[#404040]'
                    }`}
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: module.color || '#3b82f6' }}
                    />
                    <span>{module.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Assignee Filters */}
          {assignees.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-2">
                Assignees
              </h4>
              <div className="flex flex-wrap gap-2">
                {assignees.map((assignee: string) => (
                  <button
                    key={assignee}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs rounded-full bg-[#0d0d0d] border border-[#262626] text-[#a3a3a3] hover:border-[#404040] transition-colors"
                  >
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs">
                      {assignee.charAt(0).toUpperCase()}
                    </div>
                    <span>{assignee}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}