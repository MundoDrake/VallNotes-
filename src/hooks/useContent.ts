// ============================================
// useContent Hook - TanStack Query + Debounced Save
// ============================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contentApi } from '../services/api';
import type { ItemId } from '../types';

const CONTENT_KEY = 'content';

// ============================================
// Query Keys
// ============================================

export const contentKeys = {
  all: [CONTENT_KEY] as const,
  detail: (itemId: ItemId) => [...contentKeys.all, itemId] as const,
};

// ============================================
// Queries
// ============================================

export function useContent(itemId: ItemId | null) {
  return useQuery({
    queryKey: contentKeys.detail(itemId || ''),
    queryFn: () => contentApi.loadContent(itemId!),
    enabled: !!itemId,
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000,   // 10 minutos
  });
}

// ============================================
// Save Mutation com Debounce
// ============================================

export function useSaveContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, content }: { itemId: ItemId; content: unknown }) =>
      contentApi.saveContent(itemId, content),

    // Optimistic Update
    onMutate: async ({ itemId, content }) => {
      await queryClient.cancelQueries({ queryKey: contentKeys.detail(itemId) });

      const previousContent = queryClient.getQueryData<unknown>(contentKeys.detail(itemId));

      // Atualizar cache imediatamente
      queryClient.setQueryData(contentKeys.detail(itemId), content);

      return { previousContent };
    },

    // Reverter em caso de erro
    onError: (err, { itemId }, context) => {
      console.error('Failed to save content:', err);
      if (context?.previousContent) {
        queryClient.setQueryData(contentKeys.detail(itemId), context.previousContent);
      }
    },

    // Sincronizar
    onSettled: (_data, _error, { itemId }) => {
      queryClient.invalidateQueries({ queryKey: contentKeys.detail(itemId) });
    },
  });
}

// ============================================
// Hook combinado: Load + Auto-save
// ============================================

import { useCallback, useRef, useEffect } from 'react';
import { useDebounce } from './useDebounce';

export function useContentWithAutosave(itemId: ItemId | null, debounceMs: number = 1000) {
  const { data: content, isLoading } = useContent(itemId);
  const saveMutation = useSaveContent();
  const pendingContentRef = useRef<unknown>(null);
  
  // Debounced save
  const debouncedSave = useDebounce(
    useCallback((contentToSave: unknown) => {
      if (itemId && contentToSave !== null) {
        saveMutation.mutate({ itemId, content: contentToSave });
      }
    }, [itemId, saveMutation]),
    debounceMs
  );

  // Update content with auto-save
  const updateContent = useCallback((newContent: unknown) => {
    pendingContentRef.current = newContent;
    debouncedSave(newContent);
  }, [debouncedSave]);

  // Save on unmount if pending
  useEffect(() => {
    return () => {
      if (pendingContentRef.current && itemId) {
        saveMutation.mutate({ itemId, content: pendingContentRef.current });
      }
    };
  }, [itemId, saveMutation]);

  return {
    content,
    isLoading,
    updateContent,
    isSaving: saveMutation.isPending,
    error: saveMutation.error,
  };
}
