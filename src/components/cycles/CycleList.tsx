import { useState, useCallback, useMemo } from "react";
import { Plus, Repeat, Calendar } from "lucide-react";
import { useCycles, useCreateCycle } from "../../hooks/useQueries";
import { useAppStore } from "../../stores/appStore";
import type { Cycle, CycleStatus } from "../../types/models";

interface CycleListProps {
  projectId: string;
}

// -------------------------------------------------------------------
// Status badge styling
// -------------------------------------------------------------------

const STATUS_BADGE_STYLES: Record<CycleStatus, string> = {
  draft: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  active: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  completed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
};

const STATUS_LABELS: Record<CycleStatus, string> = {
  draft: "Draft",
  active: "Active",
  completed: "Completed",
};

// -------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------

function formatDate(ts: number | null): string {
  if (!ts) return "--";
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

// -------------------------------------------------------------------
// Individual cycle row
// -------------------------------------------------------------------

interface CycleRowProps {
  cycle: Cycle;
  isActive: boolean;
  onSelect: (cycleId: string) => void;
  totalIssues: number;
  completedIssues: number;
}

function CycleRow({
  cycle,
  isActive,
  onSelect,
  totalIssues,
  completedIssues,
}: CycleRowProps) {
  const progress = totalIssues > 0 ? (completedIssues / totalIssues) * 100 : 0;

  return (
    <button
      onClick={() => onSelect(cycle.id)}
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
      <Repeat
        size={16}
        className={`flex-shrink-0 ${
          isActive
            ? "text-blue-600 dark:text-blue-400"
            : "text-gray-400"
        }`}
      />

      {/* Cycle info */}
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
            {cycle.name}
          </span>
          <span
            className={`px-2 py-0.5 text-xs rounded-full font-medium flex-shrink-0 ${
              STATUS_BADGE_STYLES[cycle.status]
            }`}
          >
            {STATUS_LABELS[cycle.status]}
          </span>
        </div>

        {/* Date range + progress */}
        <div className="flex items-center gap-3">
          {/* Date range */}
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <Calendar size={11} className="flex-shrink-0" />
            <span>
              {formatDate(cycle.startDate)} - {formatDate(cycle.endDate)}
            </span>
          </div>

          {/* Progress bar + count */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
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
      </div>
    </button>
  );
}

// -------------------------------------------------------------------
// Main CycleList component
// -------------------------------------------------------------------

export function CycleList({ projectId }: CycleListProps) {
  const { data: cycles = [], isLoading } = useCycles(projectId);
  const createCycle = useCreateCycle();
  const activeCycleId = useAppStore((s) => s.activeCycleId);
  const setActiveCycleId = useAppStore((s) => s.setActiveCycleId);

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");

  // Sort cycles: active first, then draft, then completed
  const sortedCycles = useMemo(() => {
    const order: Record<CycleStatus, number> = {
      active: 0,
      draft: 1,
      completed: 2,
    };
    return [...cycles].sort((a, b) => {
      const orderDiff = order[a.status] - order[b.status];
      if (orderDiff !== 0) return orderDiff;
      return a.sortOrder - b.sortOrder;
    });
  }, [cycles]);

  const handleSelect = useCallback(
    (cycleId: string) => {
      setActiveCycleId(activeCycleId === cycleId ? null : cycleId);
    },
    [activeCycleId, setActiveCycleId]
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

    createCycle.mutate(
      { projectId, name: trimmed },
      {
        onSuccess: (cycle) => {
          setActiveCycleId(cycle.id);
          setIsCreating(false);
          setNewName("");
        },
      }
    );
  }, [newName, projectId, createCycle, setActiveCycleId]);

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
          Cycles
        </span>
        <button
          onClick={handleCreate}
          className="flex items-center gap-1 px-2 py-1 text-xs font-medium
                     text-gray-600 dark:text-gray-400
                     hover:bg-gray-100 dark:hover:bg-gray-800
                     rounded-md transition-colors"
          title="New Cycle"
        >
          <Plus size={14} />
          <span>New Cycle</span>
        </button>
      </div>

      {/* Cycle list */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
          </div>
        )}

        {!isLoading && sortedCycles.length === 0 && !isCreating && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Repeat size={32} className="mb-3 opacity-50" />
            <p className="text-sm mb-1">No cycles yet</p>
            <p className="text-xs text-gray-400 mb-2">
              Cycles help you plan sprints and iterations
            </p>
            <button
              onClick={handleCreate}
              className="text-xs text-blue-500 hover:text-blue-600"
            >
              Create your first cycle
            </button>
          </div>
        )}

        {/* Inline new cycle input */}
        {isCreating && (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/50">
            <Repeat size={16} className="text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={handleCreateKeyDown}
              onBlur={handleCreateSubmit}
              autoFocus
              placeholder="Cycle name..."
              className="flex-1 text-sm bg-transparent border-none outline-none
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        )}

        {/* Cycle rows */}
        {sortedCycles.map((cycle) => (
          <CycleRow
            key={cycle.id}
            cycle={cycle}
            isActive={activeCycleId === cycle.id}
            onSelect={handleSelect}
            // Until individual CycleWithMeta is fetched, show 0/0 as a
            // lightweight placeholder. A parent component or detail pane
            // can use useCycleWithMeta for richer data.
            totalIssues={0}
            completedIssues={0}
          />
        ))}
      </div>
    </div>
  );
}
