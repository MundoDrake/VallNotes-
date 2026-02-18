import { useQuery } from '@tanstack/react-query';
import * as stateApi from '../services/stateApi';

// Query keys
export const stateKeys = {
  all: ['states'] as const,
  lists: () => [...stateKeys.all, 'list'] as const,
  list: (projectId: string) => [...stateKeys.lists(), projectId] as const,
};

// Hook to fetch all states for a project
export function useStates(projectId: string) {
  return useQuery({
    queryKey: stateKeys.list(projectId),
    queryFn: () => stateApi.getStates(projectId),
    enabled: !!projectId,
  });
}