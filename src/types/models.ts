// =============================================================================
// VallNotes — Notion + ClickUp + Plane hybrid architecture
// TypeScript types mirroring the Rust backend models
// =============================================================================

// -----------------------------------------------------------------------------
// Workspace
// -----------------------------------------------------------------------------

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// Project (ClickUp Space / Plane Project)
// -----------------------------------------------------------------------------

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  coverColor: string | null;
  sequenceCounter: number;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// State (Plane-style state groups)
// -----------------------------------------------------------------------------

export type StateGroup = 'backlog' | 'unstarted' | 'started' | 'completed' | 'cancelled';

export interface State {
  id: string;
  projectId: string;
  name: string;
  color: string;
  stateGroup: StateGroup;
  sortOrder: number;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// Label
// -----------------------------------------------------------------------------

export interface Label {
  id: string;
  projectId: string;
  name: string;
  color: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// Priority
// -----------------------------------------------------------------------------

export type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none';

// -----------------------------------------------------------------------------
// Issue (work item)
// -----------------------------------------------------------------------------

export interface Issue {
  id: string;
  projectId: string;
  stateId: string | null;
  parentId: string | null;
  title: string;
  descriptionJson: string | null;
  priority: Priority;
  sequenceId: number;
  startDate: number | null;
  dueDate: number | null;
  completedAt: number | null;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface IssueWithDetails {
  issue: Issue;
  state: State | null;
  labels: Label[];
  subIssueCount: number;
  projectSlug: string;
}

// -----------------------------------------------------------------------------
// Cycle (Sprint)
// -----------------------------------------------------------------------------

export type CycleStatus = 'draft' | 'active' | 'completed';

export interface Cycle {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  startDate: number | null;
  endDate: number | null;
  status: CycleStatus;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface CycleWithMeta {
  cycle: Cycle;
  totalIssues: number;
  completedIssues: number;
}

// -----------------------------------------------------------------------------
// Module
// -----------------------------------------------------------------------------

export type ModuleStatus = 'backlog' | 'planned' | 'in_progress' | 'completed' | 'cancelled';

export interface Module {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  status: ModuleStatus;
  startDate: number | null;
  targetDate: number | null;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface ModuleWithMeta {
  module: Module;
  totalIssues: number;
  completedIssues: number;
}

// -----------------------------------------------------------------------------
// Page (Notion-style)
// -----------------------------------------------------------------------------

export interface Page {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  contentJson: string | null;
  icon: string | null;
  isFavorite: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// View (saved filters)
// -----------------------------------------------------------------------------

export type ViewType = 'list' | 'board' | 'table' | 'calendar';

export interface View {
  id: string;
  projectId: string;
  name: string;
  viewType: ViewType;
  filtersJson: string;
  sortJson: string;
  groupBy: string | null;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

// -----------------------------------------------------------------------------
// Helper constants
// -----------------------------------------------------------------------------

export const STATE_GROUP_ORDER: StateGroup[] = ['backlog', 'unstarted', 'started', 'completed', 'cancelled'];

export const PRIORITY_ORDER: Priority[] = ['urgent', 'high', 'medium', 'low', 'none'];

export const PRIORITY_COLORS: Record<Priority, string> = {
  urgent: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#3b82f6',
  none: '#6b7280',
};

export const STATE_GROUP_COLORS: Record<StateGroup, string> = {
  backlog: '#a3a3a3',
  unstarted: '#3b82f6',
  started: '#eab308',
  completed: '#22c55e',
  cancelled: '#ef4444',
};

// -----------------------------------------------------------------------------
// Utility types
// -----------------------------------------------------------------------------

/** Fields automatically managed by the backend — omit when creating entities. */
export type TimestampFields = 'createdAt' | 'updatedAt';

/** Payload for creating a new Workspace. */
export type CreateWorkspace = Omit<Workspace, 'id' | TimestampFields>;

/** Payload for creating a new Project. */
export type CreateProject = Omit<Project, 'id' | 'sequenceCounter' | TimestampFields>;

/** Payload for creating a new Issue. */
export type CreateIssue = Omit<Issue, 'id' | 'sequenceId' | 'completedAt' | TimestampFields>;

/** Payload for creating a new State. */
export type CreateState = Omit<State, 'id' | TimestampFields>;

/** Payload for creating a new Label. */
export type CreateLabel = Omit<Label, 'id' | TimestampFields>;

/** Payload for creating a new Cycle. */
export type CreateCycle = Omit<Cycle, 'id' | TimestampFields>;

/** Payload for creating a new Module. */
export type CreateModule = Omit<Module, 'id' | TimestampFields>;

/** Payload for creating a new Page. */
export type CreatePage = Omit<Page, 'id' | TimestampFields>;

/** Payload for creating a new View. */
export type CreateView = Omit<View, 'id' | TimestampFields>;

/** Generic partial-update payload: every field optional except the id. */
export type UpdatePayload<T extends { id: string }> = Partial<Omit<T, 'id' | TimestampFields>> & Pick<T, 'id'>;
