import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as projectApi from '../services/projectApi';
import type { CreateProjectDto } from '../services/projectApi';

// Query keys
export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (workspaceId: string) => [...projectKeys.lists(), workspaceId] as const,
};

// Hook to fetch all projects for a workspace
export function useProjects(workspaceId: string) {
  return useQuery({
    queryKey: projectKeys.list(workspaceId),
    queryFn: () => projectApi.getProjects(workspaceId),
    enabled: !!workspaceId,
  });
}

// Hook to create a project
export function useCreateProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (dto: CreateProjectDto) => projectApi.createProject(dto),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: projectKeys.list(data.workspace_id),
      });
    },
  });
}