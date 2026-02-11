import { create } from "zustand";
import { persist } from "zustand/middleware";

// Navigation context: what section of a project the user is viewing
export type ProjectSection = "issues" | "cycles" | "modules" | "pages" | "views" | "settings";
export type IssueViewMode = "list" | "board" | "table";

interface AppStore {
  // Active workspace
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;

  // Active project
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;

  // Project section navigation
  activeSection: ProjectSection;
  setActiveSection: (section: ProjectSection) => void;

  // Issue view mode
  issueViewMode: IssueViewMode;
  setIssueViewMode: (mode: IssueViewMode) => void;

  // Active issue (for detail panel)
  activeIssueId: string | null;
  setActiveIssueId: (id: string | null) => void;

  // Active page (for editor)
  activePageId: string | null;
  setActivePageId: (id: string | null) => void;

  // Active cycle/module filter
  activeCycleId: string | null;
  setActiveCycleId: (id: string | null) => void;
  activeModuleId: string | null;
  setActiveModuleId: (id: string | null) => void;

  // UI state
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  sidebarWidth: number;
  setSidebarWidth: (width: number) => void;
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  // Search
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // Onboarding
  hasCompletedSetup: boolean;
  completeSetup: () => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // Workspace
      activeWorkspaceId: null,
      setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id, activeProjectId: null }),

      // Project
      activeProjectId: null,
      setActiveProjectId: (id) => set({
        activeProjectId: id,
        activeSection: "issues",
        activeIssueId: null,
        activePageId: null,
        activeCycleId: null,
        activeModuleId: null,
      }),

      // Section
      activeSection: "issues",
      setActiveSection: (section) => set({ activeSection: section, activeIssueId: null, activePageId: null }),

      // Issue view
      issueViewMode: "board",
      setIssueViewMode: (mode) => set({ issueViewMode: mode }),

      // Active items
      activeIssueId: null,
      setActiveIssueId: (id) => set({ activeIssueId: id }),
      activePageId: null,
      setActivePageId: (id) => set({ activePageId: id }),

      // Cycle/Module filter
      activeCycleId: null,
      setActiveCycleId: (id) => set({ activeCycleId: id }),
      activeModuleId: null,
      setActiveModuleId: (id) => set({ activeModuleId: id }),

      // UI
      sidebarOpen: true,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      sidebarWidth: 260,
      setSidebarWidth: (width) => set({ sidebarWidth: width }),
      theme: "dark",
      setTheme: (theme) => set({ theme }),

      // Command palette
      commandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

      // Onboarding
      hasCompletedSetup: false,
      completeSetup: () => set({ hasCompletedSetup: true }),
    }),
    {
      name: "vallnotes-app-store",
      partialize: (state) => ({
        activeWorkspaceId: state.activeWorkspaceId,
        activeProjectId: state.activeProjectId,
        activeSection: state.activeSection,
        issueViewMode: state.issueViewMode,
        sidebarOpen: state.sidebarOpen,
        sidebarWidth: state.sidebarWidth,
        theme: state.theme,
        hasCompletedSetup: state.hasCompletedSetup,
      }),
    }
  )
);
