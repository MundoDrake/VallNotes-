import { useEffect, useState } from "react";
import { MainLayout } from "./components/layout/MainLayout";
import { useAppStore } from "./stores/appStore";
import { workspaceApi } from "./services/api";

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const hasCompletedSetup = useAppStore((s) => s.hasCompletedSetup);
  const completeSetup = useAppStore((s) => s.completeSetup);
  const setActiveWorkspaceId = useAppStore((s) => s.setActiveWorkspaceId);
  const theme = useAppStore((s) => s.theme);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else if (theme === "light") {
      root.classList.remove("dark");
    } else {
      // system
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.classList.toggle("dark", prefersDark);
    }
  }, [theme]);

  // Initialize: ensure at least one workspace exists
  useEffect(() => {
    const init = async () => {
      try {
        const workspaces = await workspaceApi.getAll();

        if (workspaces.length === 0) {
          // Auto-create default workspace
          const ws = await workspaceApi.create("My Workspace", "my-workspace", "Default workspace");
          setActiveWorkspaceId(ws.id);
          if (!hasCompletedSetup) completeSetup();
        } else {
          setActiveWorkspaceId(workspaces[0].id);
          if (!hasCompletedSetup) completeSetup();
        }
      } catch (error) {
        console.error("[App] Error initializing:", error);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, []);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3" />
          <p className="text-sm text-gray-400">Loading VallNotes...</p>
        </div>
      </div>
    );
  }

  return <MainLayout />;
}

export default App;
