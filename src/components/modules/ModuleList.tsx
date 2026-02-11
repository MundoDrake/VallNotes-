import { useState, useCallback, useMemo } from "react";
import { Plus, Box } from "lucide-react";
import { useModules, useCreateModule } from "../../hooks/useQueries";
import { useAppStore } from "../../stores/appStore";
import type { Module, ModuleStatus } from "../../types/models";

interface ModuleListProps {
  projectId: string;
}

// -------------------------------------------------------------------
// Status badge styling
// -------------------------------------------------------------------

const STATUS_BADGE_STYLES: Record<ModuleStatus, string> = {
  backlog: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  planned: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  in_progress:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  completed:
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const STATUS_LABELS: Record<ModuleStatus, string> = {
  backlog: "Backlog",
  planned: "Planned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

// -------------------------------------------------------------------
// Individual module row
// -------------------------------------------------------------------

interface ModuleRowProps {
  module: Module;
  isActive: boolean;
  onSelect: (moduleId: string) => void;
  totalIssues: number;
  completedIssues: number;
}

function ModuleRow({
  module,
  isActive,
  onSelect,
  totalIssues,
  completedIssues,
}: ModuleRowProps) {
  const progress = totalIssues > 0 ? (completedIssues / totalIssues) * 100 : 0;

  return (
    <button
      onClick={() => onSelect(module.id)}
      className={`
        w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left
        transition-colors group
        ${
          isActive
            ? "bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-200 dark:ring-blue-800"
            : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
        }
      `}
    >
      {/* Icon */}
      <Box
        size={16}
        className={`flex-shrink-0 ${
          isActive
            ? "text-blue-600 dark:text-blue-400"
            : "text-gray-400"
        }`}
      />

      {/* Module info */}
      <div className="flex-1 min-w-0">
        {/* Name + status */}
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`text-sm font-medium truncate ${
              isActive
                ? "text-blue-700 dark:text-blue-300"
                : "text-gray-900 dark:text-white"
            }`}
          >
            {module.name}
          </span>
          <span
            className={`px-2 py-0.5 text-xs rounded-full font-medium flex-shrink-0 ${
              STATUS_BADGE_STYLES[module.status]
            }`}
          >
            {STATUS_LABELS[module.status]}
          </span>
        </div>

        {/* Progress bar + count */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0 tabular-nums">
            {completedIssues}/{totalIssues}
          </span>
        </div>
      </div>
    </button>
  );
}

// -------------------------------------------------------------------
// Main ModuleList component
// -------------------------------------------------------------------

export function ModuleList({ projectId }: ModuleListProps) {
  const { data: modules = [], isLoading } = useModules(projectId);
  const createModule = useCreateModule();
  const activeModuleId = useAppStore((s) => s.activeModuleId);
  const setActiveModuleId = useAppStore((s) => s.setActiveModuleId);

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");

  // Sort modules: in_progress first, then planned, backlog, completed, cancelled
  const sortedModules = useMemo(() => {
    const order: Record<ModuleStatus, number> = {
      in_progress: 0,
      planned: 1,
      backlog: 2,
      completed: 3,
      cancelled: 4,
    };
    return [...modules].sort((a, b) => {
      const orderDiff = order[a.status] - order[b.status];
      if (orderDiff !== 0) return orderDiff;
      return a.sortOrder - b.sortOrder;
    });
  }, [modules]);

  const handleSelect = useCallback(
    (moduleId: string) => {
      setActiveModuleId(activeModuleId === moduleId ? null : moduleId);
    },
    [activeModuleId, setActiveModuleId]
  );

  const handleCreate = useCallback(() => {
    setIsCreating(true);
  }, []);

  const handleCreateSubmit = useCallback(() => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setIsCreating(false);
      setNewName("");
      return;
    }

    createModule.mutate(
      { projectId, name: trimmed },
      {
        onSuccess: (mod) => {
          setActiveModuleId(mod.id);
          setIsCreating(false);
          setNewName("");
        },
      }
    );
  }, [newName, projectId, createModule, setActiveModuleId]);

  const handleCreateKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleCreateSubmit();
      } else if (e.key === "Escape") {
        setIsCreating(false);
        setNewName("");
      }
    },
    [handleCreateSubmit]
  );

  return (
    <div className="bg-white dark:bg-gray-900 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Modules
        </span>
        <button
          onClick={handleCreate}
          className="flex items-center gap-1 px-2 py-1 text-xs font-medium
                     text-gray-600 dark:text-gray-400
                     hover:bg-gray-100 dark:hover:bg-gray-800
                     rounded-md transition-colors"
          title="New Module"
        >
          <Plus size={14} />
          <span>New Module</span>
        </button>
      </div>

      {/* Module list */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
          </div>
        )}

        {!isLoading && sortedModules.length === 0 && !isCreating && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Box size={32} className="mb-3 opacity-50" />
            <p className="text-sm mb-1">No modules yet</p>
            <p className="text-xs text-gray-400 mb-2">
              Modules group related issues into features or epics
            </p>
            <button
              onClick={handleCreate}
              className="text-xs text-blue-500 hover:text-blue-600"
            >
              Create your first module
            </button>
          </div>
        )}

        {/* Inline new module input */}
        {isCreating && (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/50">
            <Box size={16} className="text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={handleCreateKeyDown}
              onBlur={handleCreateSubmit}
              autoFocus
              placeholder="Module name..."
              className="flex-1 text-sm bg-transparent border-none outline-none
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        )}

        {/* Module rows */}
        {sortedModules.map((mod) => (
          <ModuleRow
            key={mod.id}
            module={mod}
            isActive={activeModuleId === mod.id}
            onSelect={handleSelect}
            // Until individual ModuleWithMeta is fetched, show 0/0 as a
            // lightweight placeholder. A parent component or detail pane
            // can use useModuleWithMeta for richer data.
            totalIssues={0}
            completedIssues={0}
          />
        ))}
      </div>
    </div>
  );
}
