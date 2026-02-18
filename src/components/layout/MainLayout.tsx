import { useState, useEffect, useMemo } from "react";
import { ViewGrid, List, Bell, Settings } from "iconoir-react";
import { MainSidebar } from "../sidebar/MainSidebar";
import { KanbanBoard } from "../kanban/KanbanBoard";
import { KanbanFilters } from "../kanban/KanbanFilters";
import { ModuleList } from "../modules/ModuleList";
import { CycleList } from "../cycles/CycleList";
import { useProjectStore } from "../../stores/projectStore";
import { useIssueStore } from "../../stores/issueStore";
import type { Project } from "../../services/projectApi";

export function MainLayout() {
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'modules' | 'cycles'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilters, setPriorityFilters] = useState<string[]>([]);
  const [moduleFilters, setModuleFilters] = useState<string[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  
  // Stores
  const currentProject = useProjectStore((state) => state.currentProject);
  const states = useIssueStore((state) => state.states);
  const issues = useIssueStore((state) => state.issues);
  const isLoading = useIssueStore((state) => state.isLoading);
  const loadIssues = useIssueStore((state) => state.loadIssues);

  // Reload issues when project changes
  useEffect(() => {
    if (currentProject) {
      loadIssues(currentProject.id);
      setSelectedProjectId(currentProject.id);
    }
  }, [currentProject, loadIssues]);

  // Filter issues (apenas para kanban/list)
  const filteredIssues = useMemo(() => {
    if (viewMode !== 'kanban' && viewMode !== 'list') return issues;

    return issues.filter((issue) => {
      // Search filter
      if (searchQuery && !issue.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !issue.description?.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      // Priority filter
      if (priorityFilters.length > 0 && !priorityFilters.includes(issue.priority)) {
        return false;
      }
      // Module filter
      if (moduleFilters.length > 0) {
        const issueModuleId = issue.module_id || 'none';
        if (!moduleFilters.includes(issueModuleId) && !(issue.module_id === undefined && moduleFilters.includes('none'))) {
          return false;
        }
      }
      return true;
    });
  }, [issues, searchQuery, priorityFilters, moduleFilters, viewMode]);

  const handleSelectProject = (_project: Project) => {
    // Project selection is handled by the project store
    setViewMode('kanban'); // Reset to kanban view
  };

  const getViewTitle = () => {
    switch (viewMode) {
      case 'kanban': return 'Kanban';
      case 'list': return 'List View';
      case 'modules': return 'Modules';
      case 'cycles': return 'Cycles';
      default: return '';
    }
  };

  return (
    <div className="h-screen flex bg-[#0d0d0d] overflow-hidden">
      {/* Sidebar */}
      <MainSidebar 
        onSelectProject={handleSelectProject}
        onSelectView={setViewMode}
        selectedProjectId={selectedProjectId}
        selectedView={viewMode}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-4 border-b border-[#1a1a1a]">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold text-white">
              {currentProject?.name || "Select a project"}
            </h1>
            
            {currentProject && viewMode !== 'modules' && viewMode !== 'cycles' && (
              <div className="flex items-center gap-1 bg-[#1a1a1a] rounded p-1">
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`px-3 py-1.5 text-sm rounded transition-colors ${
                    viewMode === 'kanban'
                      ? 'bg-[#262626] text-white'
                      : 'text-[#737373] hover:text-white'
                  }`}
                >
                  Kanban
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1.5 text-sm rounded transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[#262626] text-white'
                      : 'text-[#737373] hover:text-white'
                  }`}
                >
                  List
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {currentProject && viewMode !== 'modules' && viewMode !== 'cycles' && (
              <KanbanFilters
                issues={issues}
                projectId={currentProject.id}
                onSearch={setSearchQuery}
                onFilterPriority={setPriorityFilters}
                onFilterModule={setModuleFilters}
              />
            )}
            <button className="p-2 text-[#737373] hover:text-white hover:bg-[#1a1a1a] rounded-lg transition-colors">
              <Bell className="w-5 h-5" />
            </button>
            <button className="p-2 text-[#737373] hover:text-white hover:bg-[#1a1a1a] rounded-lg transition-colors">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Breadcrumb / View Title */}
        {currentProject && (
          <div className="px-4 py-2 border-b border-[#1a1a1a] bg-[#0d0d0d]">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#737373]">{currentProject.name}</span>
              <span className="text-[#525252]">/</span>
              <span className="text-white font-medium">{getViewTitle()}</span>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          {currentProject ? (
            viewMode === 'kanban' ? (
              <KanbanBoard
                project={currentProject}
                states={states}
                issues={filteredIssues}
                isLoading={isLoading}
              />
            ) : viewMode === 'list' ? (
              <div className="p-8 text-center text-[#737373]">
                <List className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p className="text-lg">List View</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            ) : viewMode === 'modules' ? (
              <ModuleList projectId={currentProject.id} />
            ) : viewMode === 'cycles' ? (
              <CycleList projectId={currentProject.id} />
            ) : null
          ) : (
            <div className="h-full flex items-center justify-center text-[#737373]">
              <div className="text-center">
                <ViewGrid className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p className="text-xl">Welcome to VallStrategy</p>
                <p className="text-sm mt-2">Select a project from the sidebar to get started</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}