import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as issueApi from '../services/issueApi';
import type { CreateIssueDto, UpdateIssueDto } from '../services/issueApi';

// Query keys
export const issueKeys = {
  all: ['issues'] as const,
  lists: () => [...issueKeys.all, 'list'] as const,
  list: (projectId: string) => [...issueKeys.lists(), projectId] as const,
  byState: (stateId: string) => [...issueKeys.all, 'byState', stateId] as const,
};

// Hook to fetch all issues for a project
export function useIssues(projectId: string) {
  return useQuery({
    queryKey: issueKeys.list(projectId),
    queryFn: () => issueApi.getIssues(projectId),
    enabled: !!projectId,
  });
}

// Hook to fetch issues by state
export function useIssuesByState(stateId: string) {
  return useQuery({
    queryKey: issueKeys.byState(stateId),
    queryFn: () => issueApi.getIssuesByState(stateId),
    enabled: !!stateId,
  });
}

// Hook to create an issue
export function useCreateIssue() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ dto, reporterId }: { dto: CreateIssueDto; reporterId: string }) =>
      issueApi.createIssue(dto, reporterId),
    onSuccess: (data) => {
      // Invalidate and refetch issues for the project
      queryClient.invalidateQueries({
        queryKey: issueKeys.list(data.project_id),
      });
    },
  });
}

// Hook to update an issue
export function useUpdateIssue() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ issueId, dto }: { issueId: string; dto: UpdateIssueDto }) =>
      issueApi.updateIssue(issueId, dto),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: issueKeys.list(data.project_id),
      });
    },
  });
}

// Hook to update issue state (for drag & drop)
export function useUpdateIssueState() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ 
      issueId, 
      stateId, 
      actorId 
    }: { 
      issueId: string; 
      stateId: string; 
      actorId: string 
    }) => issueApi.updateIssueState(issueId, stateId, actorId),
    onSuccess: () => {
      // Invalidate all issue lists since the issue moved between states
      queryClient.invalidateQueries({
        queryKey: issueKeys.all,
      });
    },
  });
}

// Hook to delete an issue
export function useDeleteIssue() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: issueApi.deleteIssue,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: issueKeys.all,
      });
    },
  });
}