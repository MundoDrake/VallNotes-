import { useQuery } from '@tanstack/react-query';
import { readDir, exists, readTextFile } from '@tauri-apps/plugin-fs';
import { join } from '@tauri-apps/api/path';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { parseNoteContent } from '../services/frontmatter';
import type { Workspace } from '../types';

export interface RecentFile {
  id: string;
  workspaceId: string;
  workspaceName: string;
  name: string;
  path: string;
  relativePath: string;
  title: string;
  updatedAt: string;
  type: 'file' | 'folder' | 'project';
  parentFolder?: string;
}

/**
 * Scan files recursively and return the 10 most recently modified files
 */
async function scanWorkspaceForRecentFiles(
  workspace: Workspace,
  maxFiles: number = 10
): Promise<RecentFile[]> {
  const recentFiles: RecentFile[] = [];
  
  async function scanDirectory(dirPath: string, relativePath: string = '') {
    try {
      if (!(await exists(dirPath))) return;
      
      const entries = await readDir(dirPath);
      
      for (const entry of entries) {
        // Skip hidden files
        if (entry.name.startsWith('.')) continue;
        
        const entryPath = await join(dirPath, entry.name);
        const entryRelativePath = relativePath 
          ? `${relativePath}/${entry.name}` 
          : entry.name;
        
        if (entry.isDirectory) {
          // Recursively scan subdirectories
          await scanDirectory(entryPath, entryRelativePath);
        } else {
          // Process files
          const isMd = entry.name.endsWith('.md');
          const isJson = entry.name.endsWith('.json');
          
          if (!isMd && !isJson) continue;
          
          try {
            const content = await readTextFile(entryPath);
            let title = entry.name.replace(/\.(md|json)$/, '');
            let updatedAt = new Date().toISOString();
            
            if (isMd) {
              const { frontmatter } = parseNoteContent(content);
              title = frontmatter.title || title;
              updatedAt = frontmatter.updated || updatedAt;
            } else {
              // Legacy JSON
              const data = JSON.parse(content);
              title = data.title || title;
              updatedAt = data.updatedAt || updatedAt;
            }
            
            // Get parent folder name
            const pathParts = relativePath.split('/');
            const parentFolder = pathParts[pathParts.length - 1] || workspace.name;
            
            recentFiles.push({
              id: entryPath,
              workspaceId: workspace.id,
              workspaceName: workspace.name,
              name: entry.name,
              path: entryPath,
              relativePath: entryRelativePath,
              title,
              updatedAt,
              type: 'file',
              parentFolder,
            });
          } catch (err) {
            console.warn(`Error reading file ${entryPath}:`, err);
          }
        }
      }
    } catch (error) {
      console.error(`Error scanning directory ${dirPath}:`, error);
    }
  }
  
  await scanDirectory(workspace.path);
  
  // Sort by updatedAt descending and take maxFiles
  return recentFiles
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, maxFiles);
}

/**
 * Hook to fetch recent files from all workspaces
 */
export function useRecentFiles(maxFiles: number = 10) {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  
  return useQuery({
    queryKey: ['recentFiles', workspaces.map(w => w.id).join(',')],
    queryFn: async (): Promise<RecentFile[]> => {
      if (workspaces.length === 0) return [];
      
      // Scan all workspaces in parallel
      const allFiles = await Promise.all(
        workspaces.map((workspace) => scanWorkspaceForRecentFiles(workspace, maxFiles))
      );
      
      // Flatten and sort all files
      return allFiles
        .flat()
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, maxFiles);
    },
    enabled: workspaces.length > 0,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

/**
 * Format relative time (e.g., "24 days ago", "2 hours ago")
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
  
  return `${Math.floor(diffInSeconds / 2592000)} months ago`;
}