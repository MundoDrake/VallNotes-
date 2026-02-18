import { useEffect, useState } from "react";
import { MainLayout } from "./components/layout/MainLayout";
import { useWorkspaceStore } from "./stores/workspaceStore";
import { useProjectStore } from "./stores/projectStore";
import { useIssueStore } from "./stores/issueStore";


function App() {
  const [isLoading, setIsLoading] = useState(true);
  // Plane.so stores
  const loadWorkspaces = useWorkspaceStore((state) => state.loadWorkspaces);
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace);
  const currentWorkspace = useWorkspaceStore((state) => state.currentWorkspace);
  const loadProjects = useProjectStore((state) => state.loadProjects);
  const createProject = useProjectStore((state) => state.createProject);
  const currentProject = useProjectStore((state) => state.currentProject);
  const loadStates = useIssueStore((state) => state.loadStates);
  const loadIssues = useIssueStore((state) => state.loadIssues);

  // Initialize app
  useEffect(() => {
    initializeApp();
  }, []);

  // Load projects when workspace changes
  useEffect(() => {
    if (currentWorkspace) {
      loadProjects(currentWorkspace.id);
    }
  }, [currentWorkspace, loadProjects]);

  // Load states and issues when project changes
  useEffect(() => {
    if (currentProject) {
      loadStates(currentProject.id);
      loadIssues(currentProject.id);
    }
  }, [currentProject, loadStates, loadIssues]);

  const initializeApp = async () => {
    try {
      setIsLoading(true);
      
      // Load workspaces
      await loadWorkspaces();
      
      // Check if we need to create initial workspace
      const workspaces = useWorkspaceStore.getState().workspaces;
      if (workspaces.length === 0) {
        // Create default workspace
        await createWorkspace("VallStrategy", "vallstrategy");
      }
      
      // Check if we need to create initial projects
      const currentWs = useWorkspaceStore.getState().currentWorkspace;
      if (currentWs) {
        await loadProjects(currentWs.id);
        const projects = useProjectStore.getState().projects;
        
        if (projects.length === 0) {
          // Create default projects
          await createProject({
            workspace_id: currentWs.id,
            name: "Vanguarda",
            slug: "vanguarda",
            identifier: "VANGUARDA",
          });
          await createProject({
            workspace_id: currentWs.id,
            name: "Vall Strategy",
            slug: "vall-strategy",
            identifier: "VALL",
          });
        }
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error("[App] Error initializing app:", error);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen w-full bg-[#0d0d0d] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#a3a3a3] text-sm">Loading VallStrategy...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#0d0d0d] text-white overflow-hidden">
      <MainLayout />
    </div>
  );
}

export default App;