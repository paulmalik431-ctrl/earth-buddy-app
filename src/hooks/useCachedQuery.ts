import { useState, useEffect, useCallback, useRef } from 'react';
import { getCache, setCache, isCacheFresh, CACHE_KEYS } from '@/lib/cache';

interface UseCachedQueryOptions<T> {
  /** Cache key */
  key: string;
  /** Fetcher function */
  fetcher: () => Promise<T>;
  /** Time to live in ms (default: 5 min) */
  ttl?: number;
  /** Initial data to show before cache/fetch */
  initialData?: T;
  /** Whether to fetch on mount (default: true) */
  enabled?: boolean;
}

interface UseCachedQueryResult<T> {
  data: T | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  /** True if data came from cache */
  fromCache: boolean;
}

/**
 * Hook for stale-while-revalidate data fetching
 * Shows cached data instantly, refreshes in background
 */
export function useCachedQuery<T>({
  key,
  fetcher,
  ttl = 5 * 60 * 1000,
  initialData,
  enabled = true,
}: UseCachedQueryOptions<T>): UseCachedQueryResult<T> {
  // Initialize state with cached data or initial data
  const [data, setData] = useState<T | null>(() => {
    const cached = getCache<T>(key);
    return cached ?? initialData ?? null;
  });
  const [isLoading, setIsLoading] = useState(!getCache<T>(key));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [fromCache, setFromCache] = useState(!!getCache<T>(key));
  
  const fetchedRef = useRef(false);

  const refetch = useCallback(async () => {
    try {
      setIsRefreshing(true);
      setError(null);
      const freshData = await fetcher();
      setData(freshData);
      setCache(key, freshData, { ttl });
      setFromCache(false);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Fetch failed'));
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  }, [key, fetcher, ttl]);

  useEffect(() => {
    if (!enabled || fetchedRef.current) return;
    fetchedRef.current = true;

    const cached = getCache<T>(key);
    const fresh = isCacheFresh(key);

    if (cached) {
      setData(cached);
      setFromCache(true);
      setIsLoading(false);

      // If stale, refresh in background
      if (!fresh) {
        refetch();
      }
    } else {
      // No cache, fetch immediately
      refetch();
    }
  }, [key, enabled, refetch]);

  return { data, isLoading, isRefreshing, error, refetch, fromCache };
}

export { CACHE_KEYS };
