/**
 * Types for Dashboard feature
 */

export interface QuickLink {
  id: string;
  title: string;
  url: string;
  icon?: string;
  color?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateQuickLinkDto {
  title: string;
  url: string;
  icon?: string;
  color?: string;
}

export interface UpdateQuickLinkDto {
  title?: string;
  url?: string;
  icon?: string;
  color?: string;
}

export interface RecentItem {
  id: string;
  type: 'workspace' | 'folder' | 'file' | 'project';
  title: string;
  path: string;
  workspaceId?: string;
  modifiedAt: string;
  icon?: string;
  color?: string;
  indicators?: {
    hasCollaborators?: boolean;
    hasIssues?: boolean;
    status?: string;
  };
}

export interface DashboardWidget {
  id: string;
  type: 'quick-links' | 'recent-items' | 'stats' | 'calendar';
  title: string;
  position: number;
  isVisible: boolean;
  config?: Record<string, unknown>;
}

export interface DashboardPreferences {
  widgets: DashboardWidget[];
  showGreeting: boolean;
  quickLinksEnabled: boolean;
}
