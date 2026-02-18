import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as moduleApi from '../services/moduleApi';
import type { CreateModuleDto, UpdateModuleDto } from '../services/moduleApi';

export const moduleKeys = {
  all: ['modules'] as const,
  lists: () => [...moduleKeys.all, 'list'] as const,
  list: (projectId: string) => [...moduleKeys.lists(), projectId] as const,
  stats: (moduleId: string) => [...moduleKeys.all, 'stats', moduleId] as const,
  issues: (moduleId: string) => [...moduleKeys.all, 'issues', moduleId] as const,
};

export function useModules(projectId: string) {
  return useQuery({
    queryKey: moduleKeys.list(projectId),
    queryFn: () => moduleApi.getModules(projectId),
    enabled: !!projectId,
  });
}

export function useModuleStats(moduleId: string) {
  return useQuery({
    queryKey: moduleKeys.stats(moduleId),
    queryFn: () => moduleApi.getModuleStats(moduleId),
    enabled: !!moduleId,
  });
}

export function useModuleIssues(moduleId: string) {
  return useQuery({
    queryKey: moduleKeys.issues(moduleId),
    queryFn: () => moduleApi.getModuleIssues(moduleId),
    enabled: !!moduleId,
  });
}

export function useCreateModule() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (dto: CreateModuleDto) => moduleApi.createModule(dto),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: moduleKeys.list(data.project_id),
      });
    },
  });
}

export function useUpdateModule() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateModuleDto }) => 
      moduleApi.updateModule(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: moduleKeys.all,
      });
    },
  });
}

export function useDeleteModule() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: moduleApi.deleteModule,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: moduleKeys.all,
      });
    },
  });
}

export function useRecalculateModuleStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: moduleApi.recalculateModuleStatus,
    onSuccess: (_, moduleId) => {
      queryClient.invalidateQueries({
        queryKey: moduleKeys.stats(moduleId),
      });
      queryClient.invalidateQueries({
        queryKey: moduleKeys.all,
      });
    },
  });
}