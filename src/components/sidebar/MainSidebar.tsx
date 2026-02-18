import { useEffect, useState } from 'react';
import { 
  NavArrowDown, 
  NavArrowRight, 
  Plus,
  ViewGrid, 
  List, 
  Box, 
  Calendar,
  Settings,
  Folder,
  Search
} from 'iconoir-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useProjectStore } from '../../stores/projectStore';
import { useIssueStore } from '../../stores/issueStore';
import type { Project } from '../../services/projectApi';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface MainSidebarProps {
  onSelectProject: (project: Project) => void;
  onSelectView?: (view: 'kanban' | 'list' | 'modules' | 'cycles') => void;
  selectedProjectId?: string | null;
  selectedView?: 'kanban' | 'list' | 'modules' | 'cycles';
}

/**
 * Sidebar Principal do VallNotes
 * 
 * Usa o design system com tokens vn-*
 */
export function MainSidebar({ 
  onSelectProject, 
  onSelectView,
  selectedProjectId,
  selectedView = 'kanban'
}: MainSidebarProps) {
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  
  // Workspace state
  const currentWorkspace = useWorkspaceStore((state) => state.currentWorkspace);
  const loadWorkspaces = useWorkspaceStore((state) => state.loadWorkspaces);
  
  // Project state
  const projects = useProjectStore((state) => state.projects);
  const loadProjects = useProjectStore((state) => state.loadProjects);
  const createProject = useProjectStore((state) => state.createProject);
  const setCurrentProject = useProjectStore((state) => state.setCurrentProject);

  // Issue state
  const loadStates = useIssueStore((state) => state.loadStates);
  const loadIssues = useIssueStore((state) => state.loadIssues);

  // Load workspaces on mount
  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  // Load projects when workspace changes
  useEffect(() => {
    if (currentWorkspace) {
      loadProjects(currentWorkspace.id);
    }
  }, [currentWorkspace, loadProjects]);

  // Auto-expand selected project
  useEffect(() => {
    if (selectedProjectId) {
      setExpandedProjects(prev => new Set([...prev, selectedProjectId]));
    }
  }, [selectedProjectId]);

  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const handleSelectProject = async (project: Project, view: 'kanban' | 'list' | 'modules' | 'cycles' = 'kanban') => {
    setCurrentProject(project);
    onSelectProject(project);
    onSelectView?.(view);
    
    // Load states and issues for the project
    await loadStates(project.id);
    await loadIssues(project.id);
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim() || !currentWorkspace) return;
    
    const slug = newProjectName.toLowerCase().replace(/\s+/g, '-');
    const identifier = newProjectName.toUpperCase().replace(/\s+/g, '').slice(0, 4);
    
    await createProject({
      workspace_id: currentWorkspace.id,
      name: newProjectName,
      slug,
      identifier,
    });
    
    setNewProjectName('');
    setShowCreateProject(false);
  };

  return (
    <aside className="w-64 bg-vn-bg-sidebar h-full flex flex-col border-r border-vn-border-subtle">
      {/* Header - Workspace Selector */}
      <div className="p-4 border-b border-vn-border-subtle">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-vn-cta to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">V</span>
          </div>
          <div className="flex-1">
            <h1 className="text-vn-text-1 font-semibold text-sm">
              {currentWorkspace?.name || 'VallStrategy'}
            </h1>
            <p className="text-vn-text-3 text-xs">Workspace</p>
          </div>
          <NavArrowDown className="w-4 h-4 text-vn-text-3" />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-2 space-y-1">
        <button className="vn-sidebar-item w-full">
          <Search className="w-4 h-4" />
          <span>Search</span>
        </button>
      </div>

      {/* Divider */}
      <div className="mx-4 my-2 border-t border-vn-border-subtle" />

      {/* Projects Section */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-2 flex items-center justify-between">
          <h2 className="text-xs font-medium text-vn-text-3 uppercase tracking-wider">
            Projects
          </h2>
          <Button
            variant="icon"
            size="sm"
            onClick={() => setShowCreateProject(!showCreateProject)}
            className="text-vn-text-3 hover:text-vn-text-1"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {/* Create Project Form */}
        {showCreateProject && (
          <div className="px-4 py-2">
            <Input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateProject();
              }}
            />
            <div className="flex gap-2 mt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowCreateProject(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="cta"
                size="sm"
                onClick={handleCreateProject}
                className="flex-1"
              >
                Create
              </Button>
            </div>
          </div>
        )}

        {/* Projects List */}
        <div className="space-y-1 px-2">
          {projects.map((project) => {
            const isExpanded = expandedProjects.has(project.id);
            const isSelected = selectedProjectId === project.id;
            
            return (
              <div key={project.id}>
                {/* Project Header */}
                <button
                  onClick={() => {
                    toggleProjectExpand(project.id);
                    if (!isSelected) {
                      handleSelectProject(project, 'kanban');
                    }
                  }}
                  className={`vn-sidebar-item w-full ${
                    isSelected ? 'active' : ''
                  }`}
                >
                  {isExpanded ? (
                    <NavArrowDown className="w-3.5 h-3.5" />
                  ) : (
                    <NavArrowRight className="w-3.5 h-3.5" />
                  )}
                  <Folder className="w-4 h-4" />
                  <span className="flex-1 text-left truncate">{project.name}</span>
                </button>

                {/* Expanded Project Views */}
                {isExpanded && (
                  <div className="ml-6 space-y-1">
                    {/* Kanban */}
                    <button
                      onClick={() => handleSelectProject(project, 'kanban')}
                      className={`vn-sidebar-item w-full text-sm ${
                        isSelected && selectedView === 'kanban' ? 'active' : ''
                      }`}
                    >
                      <ViewGrid className="w-4 h-4" />
                      <span>Kanban</span>
                    </button>
                    
                    {/* List View */}
                    <button
                      onClick={() => handleSelectProject(project, 'list')}
                      className={`vn-sidebar-item w-full text-sm ${
                        isSelected && selectedView === 'list' ? 'active' : ''
                      }`}
                    >
                      <List className="w-4 h-4" />
                      <span>List View</span>
                    </button>
                    
                    {/* Modules */}
                    <button
                      onClick={() => handleSelectProject(project, 'modules')}
                      className={`vn-sidebar-item w-full text-sm ${
                        isSelected && selectedView === 'modules' ? 'active' : ''
                      }`}
                    >
                      <Box className="w-4 h-4" />
                      <span>Modules</span>
                    </button>
                    
                    {/* Cycles */}
                    <button
                      onClick={() => handleSelectProject(project, 'cycles')}
                      className={`vn-sidebar-item w-full text-sm ${
                        isSelected && selectedView === 'cycles' ? 'active' : ''
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Cycles</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-vn-border-subtle">
        <button className="vn-sidebar-item w-full">
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
