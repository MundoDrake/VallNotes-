import { useEffect } from "react";
import { useAppStore } from "../../stores/appStore";
import { useWorkspaces } from "../../hooks/useQueries";
import { AppSidebar } from "../sidebar/AppSidebar";
import { IssueListView } from "../issues/IssueListView";
import { IssueBoardView } from "../issues/IssueBoardView";
import { PageEditor } from "../pages/PageEditor";
import { PageList } from "../pages/PageList";
import { CycleList } from "../cycles/CycleList";
import { ModuleList } from "../modules/ModuleList";
import { Menu, PanelLeftClose, LayoutList, Kanban, Table2 } from "lucide-react";

export function MainLayout() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const activeSection = useAppStore((s) => s.activeSection);
  const activePageId = useAppStore((s) => s.activePageId);
  const issueViewMode = useAppStore((s) => s.issueViewMode);
  const setIssueViewMode = useAppStore((s) => s.setIssueViewMode);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const setActiveWorkspaceId = useAppStore((s) => s.setActiveWorkspaceId);

  const { data: workspaces } = useWorkspaces();

  // Auto-select first workspace if none active
  useEffect(() => {
    if (!activeWorkspaceId && workspaces && workspaces.length > 0) {
      setActiveWorkspaceId(workspaces[0].id);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspaceId]);

  // Keyboard shortcut Ctrl/Cmd + B
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const renderContent = () => {
    if (!activeProjectId) {
      return (
        <div className="h-full flex items-center justify-center text-gray-400">
          <div className="text-center">
            <p className="text-lg mb-2">Selecione um projeto</p>
            <p className="text-sm">Crie ou selecione um projeto na sidebar</p>
          </div>
        </div>
      );
    }

    switch (activeSection) {
      case "issues":
        if (issueViewMode === "board") {
          return <IssueBoardView projectId={activeProjectId} />;
        }
        return <IssueListView projectId={activeProjectId} />;

      case "cycles":
        return <CycleList projectId={activeProjectId} />;

      case "modules":
        return <ModuleList projectId={activeProjectId} />;

      case "pages":
        if (activePageId) {
          return <PageEditor pageId={activePageId} />;
        }
        return <PageList projectId={activeProjectId} />;

      case "views":
        return (
          <div className="h-full flex items-center justify-center text-gray-400">
            <p className="text-sm">Views em breve</p>
          </div>
        );

      case "settings":
        return (
          <div className="h-full flex items-center justify-center text-gray-400">
            <p className="text-sm">Configuracoes do projeto</p>
          </div>
        );

      default:
        return null;
    }
  };

  const renderViewToggle = () => {
    if (activeSection !== "issues" || !activeProjectId) return null;

    return (
      <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-md p-0.5">
        <button
          onClick={() => setIssueViewMode("list")}
          className={`p-1.5 rounded transition-colors ${
            issueViewMode === "list"
              ? "bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-gray-100"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
          title="List view"
        >
          <LayoutList className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setIssueViewMode("board")}
          className={`p-1.5 rounded transition-colors ${
            issueViewMode === "board"
              ? "bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-gray-100"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
          title="Board view"
        >
          <Kanban className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setIssueViewMode("table")}
          className={`p-1.5 rounded transition-colors ${
            issueViewMode === "table"
              ? "bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-gray-100"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
          title="Table view"
        >
          <Table2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  const getSectionTitle = () => {
    switch (activeSection) {
      case "issues": return "Issues";
      case "cycles": return "Cycles";
      case "modules": return "Modules";
      case "pages": return "Pages";
      case "views": return "Views";
      case "settings": return "Settings";
      default: return "";
    }
  };

  return (
    <div className="h-screen flex bg-white dark:bg-gray-900 overflow-hidden">
      {/* Sidebar */}
      <div
        className={`flex-shrink-0 transition-all duration-300 ease-in-out ${
          sidebarOpen ? "w-60 opacity-100" : "w-0 opacity-0 overflow-hidden"
        }`}
      >
        <AppSidebar />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Header */}
        <div className="h-11 flex items-center justify-between px-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300
                         hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
              title={sidebarOpen ? "Fechar sidebar (Ctrl+B)" : "Abrir sidebar (Ctrl+B)"}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>

            {activeProjectId && (
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {getSectionTitle()}
              </span>
            )}
          </div>

          {renderViewToggle()}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
