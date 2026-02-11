import { useMemo, useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
  type DropAnimation,
  defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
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
  useUpdateIssueState,
} from "../../hooks/useQueries";
import { useAppStore } from "../../stores/appStore";
import type { Issue, State, Label, Priority } from "../../types/models";
import { PRIORITY_COLORS, STATE_GROUP_ORDER } from "../../types/models";
import { CreateIssueInline } from "./CreateIssueInline";

// ---------------------------------------------------------------------------
// Priority icon helper
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Kanban card (sortable / draggable)
// ---------------------------------------------------------------------------

interface BoardCardProps {
  issue: Issue;
  labels: Label[];
  projectSlug: string;
  isOverlay?: boolean;
  onClick?: () => void;
}

function BoardCard({
  issue,
  labels,
  projectSlug,
  isOverlay = false,
  onClick,
}: BoardCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: issue.id,
    data: { type: "issue", issue },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const sequenceLabel = `${projectSlug.toUpperCase()}-${issue.sequenceId}`;

  const formattedDue = issue.dueDate
    ? format(new Date(issue.dueDate), "MMM d")
    : null;

  const isOverdue =
    issue.dueDate !== null && issue.dueDate < Date.now() && !issue.completedAt;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`
        p-3 rounded-lg bg-white dark:bg-gray-800
        border border-gray-200 dark:border-gray-700
        shadow-sm hover:shadow-md transition-shadow cursor-pointer
        ${isOverlay ? "shadow-lg ring-2 ring-blue-500 rotate-1" : ""}
      `}
    >
      {/* Sequence ID */}
      <span className="text-xs text-gray-400 dark:text-gray-500 font-mono">
        {sequenceLabel}
      </span>

      {/* Title */}
      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-1 line-clamp-2">
        {issue.title}
      </p>

      {/* Bottom row: priority + labels + due date */}
      <div className="flex items-center gap-2 mt-2 flex-wrap">
        {issue.priority !== "none" && (
          <PriorityIcon priority={issue.priority} />
        )}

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

        {formattedDue && (
          <span
            className={`
              ml-auto inline-flex items-center gap-1 text-[11px]
              ${isOverdue ? "text-red-500" : "text-gray-400 dark:text-gray-500"}
            `}
          >
            <Calendar size={11} />
            {formattedDue}
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kanban column (droppable)
// ---------------------------------------------------------------------------

interface BoardColumnProps {
  state: State;
  issues: Issue[];
  labelMap: Map<string, Label>;
  issueLabelIds: Map<string, string[]>;
  projectId: string;
  projectSlug: string;
  onCardClick: (issueId: string) => void;
}

function BoardColumn({
  state,
  issues,
  labelMap,
  issueLabelIds,
  projectId,
  projectSlug,
  onCardClick,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: state.id });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex flex-col w-72 min-w-[18rem] shrink-0
        bg-gray-50 dark:bg-gray-900/40 rounded-lg
        border border-gray-200 dark:border-gray-700
        ${isOver ? "ring-2 ring-blue-500/50" : ""}
      `}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-200 dark:border-gray-700">
        <span
          className="w-3 h-3 rounded-full shrink-0"
          style={{ backgroundColor: state.color }}
        />
        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 truncate">
          {state.name}
        </span>
        <span className="ml-auto text-xs text-gray-400 bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
          {issues.length}
        </span>
      </div>

      {/* Cards list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[120px]">
        <SortableContext
          items={issues.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          {issues.map((issue) => {
            const lblIds = issueLabelIds.get(issue.id) ?? [];
            const lbls = lblIds
              .map((id) => labelMap.get(id))
              .filter(Boolean) as Label[];

            return (
              <BoardCard
                key={issue.id}
                issue={issue}
                labels={lbls}
                projectSlug={projectSlug}
                onClick={() => onCardClick(issue.id)}
              />
            );
          })}
        </SortableContext>

        {issues.length === 0 && (
          <div className="text-center py-8 text-gray-400 dark:text-gray-600 text-xs">
            No issues
          </div>
        )}
      </div>

      {/* Inline create */}
      <div className="px-2 pb-2">
        <CreateIssueInline projectId={projectId} stateId={state.id} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main board view
// ---------------------------------------------------------------------------

export function IssueBoardView() {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const setActiveIssueId = useAppStore((s) => s.setActiveIssueId);

  const { data: project } = useProject(activeProjectId);
  const { data: issues = [], isLoading: issuesLoading } =
    useIssues(activeProjectId);
  const { data: states = [], isLoading: statesLoading } =
    useStates(activeProjectId);
  const { data: labels = [] } = useLabels(activeProjectId);

  const updateState = useUpdateIssueState();

  const [activeId, setActiveId] = useState<string | null>(null);

  // Build lookup maps
  const labelMap = useMemo(
    () => new Map(labels.map((l) => [l.id, l])),
    [labels],
  );

  // For now we don't have a dedicated per-issue label query in the list
  // response, so we use an empty map. When the API returns labels per issue
  // this can be populated.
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

  // Group issues by stateId
  const issuesByState = useMemo(() => {
    const map = new Map<string, Issue[]>();
    sortedStates.forEach((s) => map.set(s.id, []));
    issues.forEach((issue) => {
      if (issue.stateId && map.has(issue.stateId)) {
        map.get(issue.stateId)!.push(issue);
      }
    });
    // Sort cards within each column by sortOrder
    map.forEach((list) => list.sort((a, b) => a.sortOrder - b.sortOrder));
    return map;
  }, [issues, sortedStates]);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);

      if (!over) return;

      const draggedIssueId = active.id as string;
      const overId = over.id as string;

      // Determine target state: overId could be a state id (column) or
      // another issue id (card inside a column).
      let targetStateId: string | null = null;

      if (sortedStates.some((s) => s.id === overId)) {
        targetStateId = overId;
      } else {
        // Dropped on another card -- find which column that card lives in.
        const overIssue = issues.find((i) => i.id === overId);
        targetStateId = overIssue?.stateId ?? null;
      }

      if (!targetStateId) return;

      // Only update if the state actually changed.
      const draggedIssue = issues.find((i) => i.id === draggedIssueId);
      if (!draggedIssue || draggedIssue.stateId === targetStateId) return;

      await updateState.mutateAsync({
        issueId: draggedIssueId,
        stateId: targetStateId,
      });
    },
    [sortedStates, issues, updateState],
  );

  const dropAnimation: DropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({
      styles: { active: { opacity: "0.5" } },
    }),
  };

  // Active card for drag overlay
  const activeIssue = useMemo(
    () => (activeId ? issues.find((i) => i.id === activeId) ?? null : null),
    [activeId, issues],
  );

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
    <div className="h-full overflow-x-auto overflow-y-hidden">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 h-full p-4 min-w-max">
          {sortedStates.map((state) => (
            <BoardColumn
              key={state.id}
              state={state}
              issues={issuesByState.get(state.id) ?? []}
              labelMap={labelMap}
              issueLabelIds={issueLabelIds}
              projectId={activeProjectId!}
              projectSlug={projectSlug}
              onCardClick={setActiveIssueId}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={dropAnimation}>
          {activeIssue ? (
            <BoardCard
              issue={activeIssue}
              labels={[]}
              projectSlug={projectSlug}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
