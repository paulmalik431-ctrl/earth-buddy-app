/**
 * NetworkClient - Unified wrapper for Supabase/fetch calls
 * 
 * Features:
 * - AbortController timeout (default 12s)
 * - Automatic logging with perfLogger
 * - Retry with exponential backoff for idempotent reads
 * - Consistent error handling
 */

import { supabase } from '@/integrations/supabase/client';
import { logNetworkPerf } from './perfLogger';

// Default timeout in milliseconds
const DEFAULT_TIMEOUT_MS = 12000;

// Max retries for idempotent operations
const MAX_RETRIES = 2;

// Backoff base in milliseconds
const BACKOFF_BASE_MS = 1000;

interface FetchOptions {
  timeout?: number;
  retries?: number;
  signal?: AbortSignal;
}

interface QueryResult<T> {
  data: T | null;
  error: Error | null;
  timedOut: boolean;
}

/**
 * Create an AbortController with timeout
 */
function createTimeoutController(timeoutMs: number, externalSignal?: AbortSignal): {
  controller: AbortController;
  cleanup: () => void;
} {
  const controller = new AbortController();
  
  const timeout = setTimeout(() => {
    controller.abort(new Error('Request timeout'));
  }, timeoutMs);
  
  // Link to external signal if provided
  if (externalSignal) {
    externalSignal.addEventListener('abort', () => {
      controller.abort(externalSignal.reason);
    });
  }
  
  return {
    controller,
    cleanup: () => clearTimeout(timeout),
  };
}

/**
 * Sleep for exponential backoff
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Wrap a Supabase query with timeout and logging
 */
export async function withTimeout<T>(
  queryFn: (signal: AbortSignal) => Promise<{ data: T | null; error: any }>,
  options: FetchOptions = {}
): Promise<QueryResult<T>> {
  const { timeout = DEFAULT_TIMEOUT_MS, retries = 0 } = options;
  const startTime = performance.now();
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    const { controller, cleanup } = createTimeoutController(timeout, options.signal);
    
    try {
      // Add backoff for retries
      if (attempt > 0) {
        const backoffMs = BACKOFF_BASE_MS * Math.pow(2, attempt - 1);
        await sleep(backoffMs);
      }
      
      const result = await queryFn(controller.signal);
      cleanup();
      
      const duration = performance.now() - startTime;
      
      if (result.error) {
        logNetworkPerf('supabase', 'query', 'error', Math.round(duration));
        lastError = new Error(result.error.message || 'Query failed');
        continue;
      }
      
      logNetworkPerf('supabase', 'query', 200, Math.round(duration));
      
      return {
        data: result.data,
        error: null,
        timedOut: false,
      };
    } catch (err: any) {
      cleanup();
      
      const duration = performance.now() - startTime;
      const isTimeout = err?.message?.includes('timeout') || err?.name === 'AbortError';
      
      logNetworkPerf('supabase', 'query', isTimeout ? 'timeout' : 'error', Math.round(duration));
      
      if (isTimeout) {
        return {
          data: null,
          error: new Error('Request timed out. Please try again.'),
          timedOut: true,
        };
      }
      
      lastError = err;
    }
  }
  
  return {
    data: null,
    error: lastError || new Error('Request failed'),
    timedOut: false,
  };
}

/**
 * Fetch with timeout for raw fetch calls
 */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  options: FetchOptions = {}
): Promise<Response> {
  const { timeout = DEFAULT_TIMEOUT_MS } = options;
  const { controller, cleanup } = createTimeoutController(timeout, options.signal);
  const startTime = performance.now();
  
  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
    
    cleanup();
    const duration = performance.now() - startTime;
    logNetworkPerf(url, init.method || 'GET', response.status, Math.round(duration));
    
    return response;
  } catch (err: any) {
    cleanup();
    const duration = performance.now() - startTime;
    const isTimeout = err?.message?.includes('timeout') || err?.name === 'AbortError';
    
    logNetworkPerf(url, init.method || 'GET', isTimeout ? 'timeout' : 'error', Math.round(duration));
    
    if (isTimeout) {
      throw new Error('Request timed out. Please try again.');
    }
    throw err;
  }
}

/**
 * Convenience wrapper for Supabase RPC with timeout and retry
 */
export async function rpcWithTimeout<T>(
  fnName: string,
  params: Record<string, unknown> = {},
  options: FetchOptions = {}
): Promise<QueryResult<T>> {
  const { retries = MAX_RETRIES, ...rest } = options;
  
  return withTimeout<T>(
    async () => {
      const result = await supabase.rpc(fnName as any, params);
      return result;
    },
    { retries, ...rest }
  );
}

/**
 * Convenience wrapper for Supabase select queries with timeout
 */
export async function selectWithTimeout<T>(
  table: string,
  columns: string,
  filters: (query: any) => any,
  options: FetchOptions = {}
): Promise<QueryResult<T[]>> {
  const { retries = MAX_RETRIES, ...rest } = options;
  
  return withTimeout<T[]>(
    async () => {
      let query = supabase.from(table as any).select(columns);
      query = filters(query);
      const result = await query;
      return { data: result.data as T[] | null, error: result.error };
    },
    { retries, ...rest }
  );
}

/**
 * Invoke Supabase Edge Function with timeout
 */
export async function invokeWithTimeout<T>(
  fnName: string,
  body: Record<string, unknown> = {},
  options: FetchOptions = {}
): Promise<QueryResult<T>> {
  const { timeout = DEFAULT_TIMEOUT_MS } = options;
  const startTime = performance.now();
  
  // Supabase functions.invoke doesn't support AbortController directly
  // So we race with a timeout promise
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Request timeout')), timeout);
  });
  
  try {
    const result = await Promise.race([
      supabase.functions.invoke(fnName, { body }),
      timeoutPromise,
    ]);
    
    const duration = performance.now() - startTime;
    
    if (result.error) {
      logNetworkPerf(`fn/${fnName}`, 'POST', 'error', Math.round(duration));
      return {
        data: null,
        error: new Error(result.error.message || 'Function call failed'),
        timedOut: false,
      };
    }
    
    logNetworkPerf(`fn/${fnName}`, 'POST', 200, Math.round(duration));
    
    return {
      data: result.data as T,
      error: null,
      timedOut: false,
    };
  } catch (err: any) {
    const duration = performance.now() - startTime;
    const isTimeout = err?.message?.includes('timeout');
    
    logNetworkPerf(`fn/${fnName}`, 'POST', isTimeout ? 'timeout' : 'error', Math.round(duration));
    
    return {
      data: null,
      error: new Error(isTimeout ? 'Request timed out. Please try again.' : err.message),
      timedOut: isTimeout,
    };
  }
}

// Export for use across the app
export const networkClient = {
  withTimeout,
  fetchWithTimeout,
  rpcWithTimeout,
  selectWithTimeout,
  invokeWithTimeout,
};
