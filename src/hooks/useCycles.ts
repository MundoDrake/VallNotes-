import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as cycleApi from '../services/cycleApi';
import type { CreateCycleDto, UpdateCycleDto } from '../services/cycleApi';

export const cycleKeys = {
  all: ['cycles'] as const,
  lists: () => [...cycleKeys.all, 'list'] as const,
  list: (projectId: string) => [...cycleKeys.lists(), projectId] as const,
  active: (projectId: string) => [...cycleKeys.list(projectId), 'active'] as const,
};

export function useCycles(projectId: string) {
  return useQuery({
    queryKey: cycleKeys.list(projectId),
    queryFn: () => cycleApi.getCycles(projectId),
    enabled: !!projectId,
  });
}

export function useActiveCycle(projectId: string) {
  const { data: cycles } = useCycles(projectId);
  return cycles?.find(c => c.status === 'active');
}

export function useCreateCycle() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (dto: CreateCycleDto) => cycleApi.createCycle(dto),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: cycleKeys.list(data.project_id),
      });
    },
  });
}

export function useUpdateCycle() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateCycleDto }) => 
      cycleApi.updateCycle(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: cycleKeys.all,
      });
    },
  });
}

export function useDeleteCycle() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: cycleApi.deleteCycle,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: cycleKeys.all,
      });
    },
  });
}