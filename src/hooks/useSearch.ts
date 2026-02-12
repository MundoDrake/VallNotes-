// ============================================
// useSearch Hook - FTS5 Search com React Query
// ============================================

import { useQuery } from '@tanstack/react-query';
import { searchApi } from '../services/api';
import type { ItemId } from '../types';

const SEARCH_KEY = 'search';

// ============================================
// Query Keys
// ============================================

export const searchKeys = {
  all: [SEARCH_KEY] as const,
  query: (workspaceId: string, query: string) => 
    [...searchKeys.all, workspaceId, query] as const,
};

// ============================================
// Search Hook
// ============================================

export function useSearch(workspaceId: string, query: string, limit?: number) {
  return useQuery({
    queryKey: searchKeys.query(workspaceId, query),
    queryFn: () => searchApi.searchItems({ workspaceId, query, limit }),
    enabled: !!workspaceId && query.length > 0,
    staleTime: 30 * 1000, // 30 segundos
    gcTime: 5 * 60 * 1000, // 5 minutos
  });
}

// ============================================
// Hook para busca com debounce
// ============================================

import { useState, useCallback } from 'react';
import { useDebounce } from './useDebounce';

export function useDebouncedSearch(workspaceId: string, debounceMs: number = 300) {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  const debouncedSetQuery = useDebounce(
    useCallback((query: string) => {
      setDebouncedQuery(query);
    }, []),
    debounceMs
  );

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    debouncedSetQuery(query);
  }, [debouncedSetQuery]);

  const { data: results, isLoading, error } = useSearch(workspaceId, debouncedQuery);

  return {
    searchQuery,
    debouncedQuery,
    results: results || [],
    isLoading,
    error,
    handleSearch,
    clearSearch: () => handleSearch(''),
  };
}

// ============================================
// Hook para busca local (client-side)
// ============================================

import { useMemo } from 'react';
import Fuse from 'fuse.js';
import type { IFuseOptions } from 'fuse.js';

interface SearchableItem {
  id: ItemId;
  title?: string | null;
  [key: string]: unknown;
}

export function useLocalSearch<T extends SearchableItem>(
  items: T[],
  searchQuery: string,
  options?: IFuseOptions<T>
) {
  const fuse = useMemo(() => {
    const defaultOptions: IFuseOptions<T> = {
      keys: ['title', 'properties'],
      threshold: 0.3,
      ...options,
    };
    return new Fuse(items, defaultOptions);
  }, [items, options]);

  const results = useMemo(() => {
    if (!searchQuery.trim()) return items;
    return fuse.search(searchQuery).map((result) => result.item);
  }, [fuse, searchQuery, items]);

  return results;
}
