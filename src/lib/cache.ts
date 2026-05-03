/**
 * Local caching utilities for offline-first reads
 * Shows last known data immediately, then refreshes in background
 */

const CACHE_PREFIX = 'eco_cache_';
const CACHE_EXPIRY_KEY = '_expiry';

interface CacheOptions {
  /** Time to live in milliseconds (default: 5 minutes) */
  ttl?: number;
  /** Whether to return stale data while revalidating (default: true) */
  staleWhileRevalidate?: boolean;
}

interface CachedData<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

/**
 * Get cached data immediately if available
 */
export function getCache<T>(key: string): T | null {
  try {
    const cached = localStorage.getItem(CACHE_PREFIX + key);
    if (!cached) return null;
    
    const parsed: CachedData<T> = JSON.parse(cached);
    return parsed.data;
  } catch {
    return null;
  }
}

/**
 * Check if cache is still fresh
 */
export function isCacheFresh(key: string): boolean {
  try {
    const cached = localStorage.getItem(CACHE_PREFIX + key);
    if (!cached) return false;
    
    const parsed: CachedData<unknown> = JSON.parse(cached);
    return Date.now() < parsed.expiry;
  } catch {
    return false;
  }
}

/**
 * Set cache with TTL
 */
export function setCache<T>(key: string, data: T, options: CacheOptions = {}): void {
  const { ttl = 5 * 60 * 1000 } = options; // Default 5 minutes
  
  try {
    const cached: CachedData<T> = {
      data,
      timestamp: Date.now(),
      expiry: Date.now() + ttl,
    };
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(cached));
  } catch (e) {
    // Storage full - clear old cache entries
    clearExpiredCache();
  }
}

/**
 * Clear specific cache entry
 */
export function clearCache(key: string): void {
  localStorage.removeItem(CACHE_PREFIX + key);
}

/**
 * Clear all expired cache entries
 */
export function clearExpiredCache(): void {
  const now = Date.now();
  const keysToRemove: string[] = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(CACHE_PREFIX)) {
      try {
        const cached = localStorage.getItem(key);
        if (cached) {
          const parsed: CachedData<unknown> = JSON.parse(cached);
          if (now > parsed.expiry) {
            keysToRemove.push(key);
          }
        }
      } catch {
        keysToRemove.push(key);
      }
    }
  }
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
}

/**
 * Clear all app cache
 */
export function clearAllCache(): void {
  const keysToRemove: string[] = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(CACHE_PREFIX)) {
      keysToRemove.push(key);
    }
  }
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
}

/**
 * Hook-friendly cache with fetch and revalidate pattern
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: CacheOptions = {}
): Promise<{ data: T; fromCache: boolean }> {
  const { ttl = 5 * 60 * 1000, staleWhileRevalidate = true } = options;
  
  // Check cache first
  const cached = getCache<T>(key);
  const isFresh = isCacheFresh(key);
  
  // If cache is fresh, return it
  if (cached && isFresh) {
    return { data: cached, fromCache: true };
  }
  
  // If stale but available, return stale and revalidate in background
  if (cached && staleWhileRevalidate) {
    // Fire and forget revalidation
    fetcher().then(data => setCache(key, data, { ttl })).catch(() => {});
    return { data: cached, fromCache: true };
  }
  
  // No cache or not stale-while-revalidate, fetch fresh
  const data = await fetcher();
  setCache(key, data, { ttl });
  return { data, fromCache: false };
}

// ============================================================
// USER-SCOPED CACHE
// All user-specific reads/writes MUST go through these helpers.
// Key shape: eco_cache:${userId}:${key}
// Never read user cache unless the current authenticated userId
// matches the userId argument — prevents cross-user leakage.
// ============================================================

const USER_CACHE_PREFIX = 'eco_cache:';

function userKey(userId: string, key: string): string {
  return `${USER_CACHE_PREFIX}${userId}:${key}`;
}

export function getUserCache<T>(userId: string | null | undefined, key: string): T | null {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(userKey(userId, key));
    if (!raw) return null;
    const parsed: CachedData<T> = JSON.parse(raw);
    if (Date.now() > parsed.expiry) {
      localStorage.removeItem(userKey(userId, key));
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function setUserCache<T>(
  userId: string | null | undefined,
  key: string,
  data: T,
  options: CacheOptions = {}
): void {
  if (!userId) return;
  const { ttl = 5 * 60 * 1000 } = options;
  try {
    const cached: CachedData<T> = {
      data,
      timestamp: Date.now(),
      expiry: Date.now() + ttl,
    };
    localStorage.setItem(userKey(userId, key), JSON.stringify(cached));
  } catch {
    clearExpiredCache();
  }
}

export function clearUserCache(userId: string | null | undefined, key?: string): void {
  if (!userId) return;
  if (key) {
    localStorage.removeItem(userKey(userId, key));
    return;
  }
  const prefix = `${USER_CACHE_PREFIX}${userId}:`;
  const toRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(prefix)) toRemove.push(k);
  }
  toRemove.forEach(k => localStorage.removeItem(k));
}

/**
 * Wipe ALL user-scoped cache entries (every user) plus legacy
 * non-scoped user-specific keys. Safe to call on logout / user switch.
 * Preserves global preferences: theme, language, country, language picker.
 */
export function clearAllUserScopedCache(): void {
  const toRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (
      k.startsWith(USER_CACHE_PREFIX) ||
      k.startsWith('eco_cache_') ||           // legacy global cache prefix
      k.startsWith('mining_') ||
      k.startsWith('onesignal_') ||
      k === 'streak_v2' ||
      k === 'user_boost_multiplier' ||
      k === 'user_is_admin' ||
      k === 'auth_user_cache_v1'
    ) {
      toRemove.push(k);
    }
  }
  toRemove.forEach(k => localStorage.removeItem(k));
}

// Cache keys for consistent usage
export const CACHE_KEYS = {
  DASHBOARD_BALANCE: 'dashboard_balance',
  DASHBOARD_STATS: 'dashboard_stats',
  USER_PROFILE: 'user_profile',
  GIGS_LIST: 'gigs_list',
  LEADERBOARD: 'leaderboard',
  PROJECTS: 'projects',
  MINING_CONFIG: 'mining_config',
} as const;
