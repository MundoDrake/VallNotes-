import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  LayoutList,
  Timer,
  Boxes,
  FileText,
  Eye,
  Settings,
  FolderKanban,
  ChevronsUpDown,
  Check,
  Loader2,
  Building2,
  X,
} from "lucide-react";
import { useAppStore, ProjectSection } from "../../stores/appStore";
import {
  useWorkspaces,
  useProjects,
  useCreateProject,
  useCreateWorkspace,
} from "../../hooks/useQueries";
import type { Workspace, Project } from "../../types/models";

// ---------------------------------------------------------------------------
// Section definitions
// ---------------------------------------------------------------------------

interface SectionDef {
  key: ProjectSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PROJECT_SECTIONS: SectionDef[] = [
  { key: "issues", label: "Issues", icon: LayoutList },
  { key: "cycles", label: "Cycles", icon: Timer },
  { key: "modules", label: "Modules", icon: Boxes },
  { key: "pages", label: "Pages", icon: FileText },
  { key: "views", label: "Views", icon: Eye },
  { key: "settings", label: "Settings", icon: Settings },
];

// ---------------------------------------------------------------------------
// Workspace selector dropdown
// ---------------------------------------------------------------------------

interface WorkspaceSelectorProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace | undefined;
  onSelect: (id: string) => void;
  isLoading: boolean;
}

function WorkspaceSelector({
  workspaces,
  activeWorkspace,
  onSelect,
  isLoading,
}: WorkspaceSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium
                   text-gray-900 dark:text-gray-100
                   hover:bg-gray-100 dark:hover:bg-gray-800
                   rounded-md transition-colors"
      >
        <Building2 className="w-4 h-4 shrink-0 text-gray-500 dark:text-gray-400" />
        <span className="flex-1 truncate text-left">
          {isLoading
            ? "Loading..."
            : activeWorkspace
              ? activeWorkspace.name
              : "Select workspace"}
        </span>
        <ChevronsUpDown className="w-4 h-4 shrink-0 text-gray-400" />
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 top-full mt-1 z-50
                      bg-white dark:bg-gray-900
                      border border-gray-200 dark:border-gray-700
                      rounded-md shadow-lg py-1 max-h-60 overflow-y-auto"
        >
          {workspaces.length === 0 && !isLoading && (
            <div className="px-3 py-2 text-xs text-gray-400">
              No workspaces found
            </div>
          )}
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              onClick={() => {
                onSelect(ws.id);
                setOpen(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm
                         text-gray-700 dark:text-gray-300
                         hover:bg-gray-100 dark:hover:bg-gray-800
                         transition-colors"
            >
              <Building2 className="w-4 h-4 shrink-0 text-gray-400" />
              <span className="flex-1 truncate text-left">{ws.name}</span>
              {activeWorkspace?.id === ws.id && (
                <Check className="w-4 h-4 shrink-0 text-blue-500" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inline input for creating projects / workspaces
// ---------------------------------------------------------------------------

interface InlineInputProps {
  placeholder: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
  isPending: boolean;
}

function InlineInput({ placeholder, onSubmit, onCancel, isPending }: InlineInputProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && value.trim()) {
      e.preventDefault();
      onSubmit(value.trim());
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <div className="flex items-center gap-1 px-3 py-1">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          // Small delay so click on X button registers before blur
          setTimeout(() => {
            if (!value.trim()) onCancel();
          }, 150);
        }}
        placeholder={placeholder}
        disabled={isPending}
        className="flex-1 min-w-0 bg-transparent text-sm text-gray-900 dark:text-gray-100
                   placeholder-gray-400 border border-gray-300 dark:border-gray-600
                   rounded-md px-2 py-1 outline-none
                   focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                   disabled:opacity-50"
      />
      {isPending ? (
        <Loader2 className="w-4 h-4 animate-spin text-gray-400 shrink-0" />
      ) : (
        <button
          onClick={onCancel}
          className="p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300
                     rounded transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Project list item
// ---------------------------------------------------------------------------

interface ProjectItemProps {
  project: Project;
  isActive: boolean;
  onSelect: () => void;
}

function ProjectItem({ project, isActive, onSelect }: ProjectItemProps) {
  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-md
                  transition-colors group
                  ${
                    isActive
                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                  }`}
    >
      <span className="text-base leading-none shrink-0">
        {project.icon || (
          <FolderKanban
            className={`w-4 h-4 ${
              isActive
                ? "text-blue-500 dark:text-blue-400"
                : "text-gray-400 dark:text-gray-500"
            }`}
          />
        )}
      </span>
      <span className="flex-1 truncate text-left">{project.name}</span>
      <ChevronRight
        className={`w-3.5 h-3.5 shrink-0 transition-transform
                    ${isActive ? "rotate-90 text-blue-500 dark:text-blue-400" : "text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100"}`}
      />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Section nav item
// ---------------------------------------------------------------------------

interface SectionItemProps {
  section: SectionDef;
  isActive: boolean;
  onSelect: () => void;
}

function SectionItem({ section, isActive, onSelect }: SectionItemProps) {
  const Icon = section.icon;
  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-sm rounded-md
                  transition-colors
                  ${
                    isActive
                      ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-medium"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
                  }`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{section.label}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Main AppSidebar
// ---------------------------------------------------------------------------

export function AppSidebar() {
  // ---- Global store ----
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const setActiveWorkspaceId = useAppStore((s) => s.setActiveWorkspaceId);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const setActiveProjectId = useAppStore((s) => s.setActiveProjectId);
  const activeSection = useAppStore((s) => s.activeSection);
  const setActiveSection = useAppStore((s) => s.setActiveSection);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  // ---- Queries ----
  const { data: workspaces = [], isLoading: isLoadingWorkspaces } = useWorkspaces();
  const { data: projects = [], isLoading: isLoadingProjects } = useProjects(activeWorkspaceId);

  // ---- Mutations ----
  const createProject = useCreateProject();
  const createWorkspace = useCreateWorkspace();

  // ---- Local state ----
  const [showNewProject, setShowNewProject] = useState(false);
  const [showNewWorkspace, setShowNewWorkspace] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);

  // ---- Derived ----
  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId),
    [workspaces, activeWorkspaceId],
  );

  // Auto-select first workspace if none selected
  useEffect(() => {
    if (!activeWorkspaceId && workspaces.length > 0) {
      setActiveWorkspaceId(workspaces[0].id);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspaceId]);

  // ---- Keyboard shortcut for search (Cmd/Ctrl + K) ----
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setCommandPaletteOpen]);

  // ---- Handlers ----
  const handleCreateProject = useCallback(
    (name: string) => {
      if (!activeWorkspaceId) return;
      createProject.mutate(
        { workspaceId: activeWorkspaceId, name },
        {
          onSuccess: (project) => {
            setShowNewProject(false);
            setActiveProjectId(project.id);
          },
        },
      );
    },
    [activeWorkspaceId, createProject, setActiveProjectId],
  );

  const handleCreateWorkspace = useCallback(
    (name: string) => {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      createWorkspace.mutate(
        { name, slug },
        {
          onSuccess: (ws) => {
            setShowNewWorkspace(false);
            setActiveWorkspaceId(ws.id);
          },
        },
      );
    },
    [createWorkspace, setActiveWorkspaceId],
  );

  const handleSelectProject = useCallback(
    (projectId: string) => {
      setActiveProjectId(activeProjectId === projectId ? null : projectId);
    },
    [activeProjectId, setActiveProjectId],
  );

  // ---- Render ----
  return (
    <aside
      className="h-full flex flex-col bg-white dark:bg-gray-900
                 border-r border-gray-200 dark:border-gray-800
                 select-none"
    >
      {/* ============================================================
          Workspace selector
          ============================================================ */}
      <div className="px-2 pt-3 pb-1">
        {workspaces.length > 0 ? (
          <WorkspaceSelector
            workspaces={workspaces}
            activeWorkspace={activeWorkspace}
            onSelect={setActiveWorkspaceId}
            isLoading={isLoadingWorkspaces}
          />
        ) : isLoadingWorkspaces ? (
          <div className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading workspaces...</span>
          </div>
        ) : showNewWorkspace ? (
          <InlineInput
            placeholder="Workspace name"
            onSubmit={handleCreateWorkspace}
            onCancel={() => setShowNewWorkspace(false)}
            isPending={createWorkspace.isPending}
          />
        ) : (
          <button
            onClick={() => setShowNewWorkspace(true)}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium
                       text-blue-600 dark:text-blue-400
                       hover:bg-blue-50 dark:hover:bg-blue-500/10
                       rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Workspace</span>
          </button>
        )}
      </div>

      {/* ============================================================
          Search bar (opens command palette)
          ============================================================ */}
      <div className="px-3 py-2">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 text-sm
                     text-gray-400 dark:text-gray-500
                     bg-gray-50 dark:bg-gray-800/60
                     border border-gray-200 dark:border-gray-700
                     rounded-md hover:border-gray-300 dark:hover:border-gray-600
                     transition-colors"
        >
          <Search className="w-4 h-4 shrink-0" />
          <span className="flex-1 text-left">Search...</span>
          <kbd
            className="hidden sm:inline-flex items-center gap-0.5 text-[10px]
                       font-medium text-gray-400 dark:text-gray-500
                       bg-gray-100 dark:bg-gray-700
                       border border-gray-200 dark:border-gray-600
                       rounded px-1 py-0.5"
          >
            <span className="text-xs">&#8984;</span>K
          </kbd>
        </button>
      </div>

      {/* ============================================================
          Divider
          ============================================================ */}
      <div className="mx-3 border-t border-gray-200 dark:border-gray-800" />

      {/* ============================================================
          Projects section
          ============================================================ */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {/* Section header */}
        <div className="flex items-center justify-between px-1 mb-1">
          <button
            onClick={() => setProjectsExpanded((p) => !p)}
            className="flex items-center gap-1 text-xs font-semibold uppercase
                       tracking-wider text-gray-500 dark:text-gray-400
                       hover:text-gray-700 dark:hover:text-gray-300
                       transition-colors"
          >
            <ChevronDown
              className={`w-3 h-3 transition-transform ${
                projectsExpanded ? "" : "-rotate-90"
              }`}
            />
            Projects
          </button>
          <button
            onClick={() => {
              if (!projectsExpanded) setProjectsExpanded(true);
              setShowNewProject(true);
            }}
            disabled={!activeWorkspaceId}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300
                       hover:bg-gray-100 dark:hover:bg-gray-800
                       rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="New Project"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {projectsExpanded && (
          <div className="flex flex-col gap-0.5">
            {/* Inline new project input */}
            {showNewProject && (
              <InlineInput
                placeholder="Project name"
                onSubmit={handleCreateProject}
                onCancel={() => setShowNewProject(false)}
                isPending={createProject.isPending}
              />
            )}

            {/* Loading indicator */}
            {isLoadingProjects && (
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-gray-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Loading projects...</span>
              </div>
            )}

            {/* Project list */}
            {!isLoadingProjects && projects.length === 0 && !showNewProject && (
              <div className="px-3 py-4 text-center">
                <FolderKanban className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-1.5" />
                <p className="text-xs text-gray-400">No projects yet</p>
              </div>
            )}

            {projects.map((project) => (
              <div key={project.id}>
                <ProjectItem
                  project={project}
                  isActive={activeProjectId === project.id}
                  onSelect={() => handleSelectProject(project.id)}
                />
              </div>
            ))}

            {/* ===================================================
                Section nav (shown under the selected project)
                =================================================== */}
            {activeProjectId && projects.some((p) => p.id === activeProjectId) && (
              <div className="ml-3 pl-3 mt-0.5 mb-1 border-l-2 border-gray-200 dark:border-gray-700 flex flex-col gap-0.5">
                {PROJECT_SECTIONS.map((section) => (
                  <SectionItem
                    key={section.key}
                    section={section}
                    isActive={activeSection === section.key}
                    onSelect={() => setActiveSection(section.key)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
