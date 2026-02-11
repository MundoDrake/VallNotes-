import { useMemo, useState, useCallback } from "react";
import {
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  SignalHigh,
  SignalMedium,
  SignalLow,
  Minus,
  Calendar,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import {
  useIssues,
  useStates,
  useLabels,
  useProject,
} from "../../hooks/useQueries";
import { useAppStore } from "../../stores/appStore";
import type { Issue, State, Label, Priority } from "../../types/models";
import { PRIORITY_COLORS, STATE_GROUP_ORDER } from "../../types/models";
import { CreateIssueInline } from "./CreateIssueInline";

// ---------------------------------------------------------------------------
// Priority helpers
// ---------------------------------------------------------------------------

const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};

function PriorityIcon({
  priority,
  size = 14,
}: {
  priority: Priority;
  size?: number;
}) {
  const color = PRIORITY_COLORS[priority];
  switch (priority) {
    case "urgent":
      return <AlertTriangle size={size} style={{ color }} />;
    case "high":
      return <SignalHigh size={size} style={{ color }} />;
    case "medium":
      return <SignalMedium size={size} style={{ color }} />;
    case "low":
      return <SignalLow size={size} style={{ color }} />;
    default:
      return <Minus size={size} style={{ color }} />;
  }
}

function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === "none") return null;

  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium"
      style={{
        color: PRIORITY_COLORS[priority],
        backgroundColor: `${PRIORITY_COLORS[priority]}18`,
      }}
    >
      <PriorityIcon priority={priority} size={12} />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Issue row
// ---------------------------------------------------------------------------

interface IssueRowProps {
  issue: Issue;
  labels: Label[];
  projectSlug: string;
  isActive: boolean;
  onClick: () => void;
}

function IssueRow({
  issue,
  labels,
  projectSlug,
  isActive,
  onClick,
}: IssueRowProps) {
  const sequenceLabel = `${projectSlug.toUpperCase()}-${issue.sequenceId}`;

  const formattedDue = issue.dueDate
    ? format(new Date(issue.dueDate), "MMM d")
    : null;

  const isOverdue =
    issue.dueDate !== null && issue.dueDate < Date.now() && !issue.completedAt;

  return (
    <div
      onClick={onClick}
      className={`
        flex items-center gap-3 px-4 py-2 cursor-pointer transition-colors
        border-b border-gray-100 dark:border-gray-800
        ${
          isActive
            ? "bg-blue-50 dark:bg-blue-900/20 border-l-2 border-l-blue-500"
            : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
        }
      `}
    >
      {/* Sequence ID */}
      <span className="text-xs text-gray-400 dark:text-gray-500 font-mono w-20 shrink-0">
        {sequenceLabel}
      </span>

      {/* Title */}
      <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate flex-1 min-w-0">
        {issue.title}
      </span>

      {/* Priority */}
      <PriorityBadge priority={issue.priority} />

      {/* Labels */}
      <div className="flex items-center gap-1 shrink-0">
        {labels.map((label) => (
          <span
            key={label.id}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium
              bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: label.color }}
            />
            {label.name}
          </span>
        ))}
      </div>

      {/* Due date */}
      {formattedDue && (
        <span
          className={`
            inline-flex items-center gap-1 text-[11px] shrink-0
            ${isOverdue ? "text-red-500" : "text-gray-400 dark:text-gray-500"}
          `}
        >
          <Calendar size={11} />
          {formattedDue}
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// State group section (collapsible)
// ---------------------------------------------------------------------------

interface StateGroupSectionProps {
  state: State;
  issues: Issue[];
  labelMap: Map<string, Label>;
  issueLabelIds: Map<string, string[]>;
  projectId: string;
  projectSlug: string;
  activeIssueId: string | null;
  onIssueClick: (issueId: string) => void;
}

function StateGroupSection({
  state,
  issues,
  labelMap,
  issueLabelIds,
  projectId,
  projectSlug,
  activeIssueId,
  onIssueClick,
}: StateGroupSectionProps) {
  const [collapsed, setCollapsed] = useState(false);

  const toggle = useCallback(() => setCollapsed((v) => !v), []);

  return (
    <div className="border-b border-gray-200 dark:border-gray-700 last:border-b-0">
      {/* Section header */}
      <button
        onClick={toggle}
        className="
          flex items-center gap-2 w-full px-4 py-2.5 text-left
          hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors
        "
      >
        {collapsed ? (
          <ChevronRight size={16} className="text-gray-400 shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-gray-400 shrink-0" />
        )}

        <span
          className="w-3 h-3 rounded-full shrink-0"
          style={{ backgroundColor: state.color }}
        />

        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
          {state.name}
        </span>

        <span className="text-xs text-gray-400 bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
          {issues.length}
        </span>
      </button>

      {/* Issue rows */}
      {!collapsed && (
        <div>
          {issues.map((issue) => {
            const lblIds = issueLabelIds.get(issue.id) ?? [];
            const lbls = lblIds
              .map((id) => labelMap.get(id))
              .filter(Boolean) as Label[];

            return (
              <IssueRow
                key={issue.id}
                issue={issue}
                labels={lbls}
                projectSlug={projectSlug}
                isActive={issue.id === activeIssueId}
                onClick={() => onIssueClick(issue.id)}
              />
            );
          })}

          {issues.length === 0 && (
            <div className="px-4 py-4 text-xs text-gray-400 dark:text-gray-600 text-center">
              No issues in this state
            </div>
          )}

          {/* Inline create at bottom of group */}
          <div className="px-4 py-1">
            <CreateIssueInline projectId={projectId} stateId={state.id} />
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main list view
// ---------------------------------------------------------------------------

export function IssueListView() {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const activeIssueId = useAppStore((s) => s.activeIssueId);
  const setActiveIssueId = useAppStore((s) => s.setActiveIssueId);

  const { data: project } = useProject(activeProjectId);
  const { data: issues = [], isLoading: issuesLoading } =
    useIssues(activeProjectId);
  const { data: states = [], isLoading: statesLoading } =
    useStates(activeProjectId);
  const { data: labels = [] } = useLabels(activeProjectId);

  // Build lookup maps
  const labelMap = useMemo(
    () => new Map(labels.map((l) => [l.id, l])),
    [labels],
  );

  // Placeholder: populated when the API returns per-issue label relations.
  const issueLabelIds = useMemo(() => new Map<string, string[]>(), []);

  // Sort states by STATE_GROUP_ORDER then sortOrder
  const sortedStates = useMemo(() => {
    return [...states].sort((a, b) => {
      const ga = STATE_GROUP_ORDER.indexOf(a.stateGroup);
      const gb = STATE_GROUP_ORDER.indexOf(b.stateGroup);
      if (ga !== gb) return ga - gb;
      return a.sortOrder - b.sortOrder;
    });
  }, [states]);

  // Group issues by stateId, preserving sortOrder within each group
  const issuesByState = useMemo(() => {
    const map = new Map<string, Issue[]>();
    sortedStates.forEach((s) => map.set(s.id, []));

    issues.forEach((issue) => {
      if (issue.stateId && map.has(issue.stateId)) {
        map.get(issue.stateId)!.push(issue);
      }
    });

    map.forEach((list) => list.sort((a, b) => a.sortOrder - b.sortOrder));
    return map;
  }, [issues, sortedStates]);

  const projectSlug = project?.slug ?? "PROJ";

  // Loading state
  if (issuesLoading || statesLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 size={24} className="animate-spin text-gray-400" />
      </div>
    );
  }

  if (sortedStates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2">
        <p className="text-sm">No states configured for this project.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg mx-4 mt-4 mb-4 overflow-hidden">
        {sortedStates.map((state) => (
          <StateGroupSection
            key={state.id}
            state={state}
            issues={issuesByState.get(state.id) ?? []}
            labelMap={labelMap}
            issueLabelIds={issueLabelIds}
            projectId={activeProjectId!}
            projectSlug={projectSlug}
            activeIssueId={activeIssueId}
            onIssueClick={setActiveIssueId}
          />
        ))}
      </div>
    </div>
  );
}
