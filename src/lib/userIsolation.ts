/**
 * User Isolation Module
 * 
 * Ensures strict separation of user data on shared devices.
 * Every piece of local state is namespaced by user ID.
 * On logout or user switch, ALL previous user state is wiped.
 */

import { resetOneSignalState } from '@/services/oneSignalCore';

const LAST_USER_KEY = 'eco_last_active_user_id';
const CACHE_PREFIX = 'eco_cache_';

// All localStorage keys that are user-specific and must be cleared on switch
const USER_SPECIFIC_KEYS = [
  'mining_session_token',
  'auth_user_cache_v1',
  'push_initialized_after_onboarding',
  'onesignal_external_user_id',
  'eco_last_active_user_id',
  'user_is_admin',
  'streak_simple_v1',
];

// Prefixes for non-cache keys that are user-scoped
const USER_KEY_PREFIXES = [
  'mining_session_token_',
  'user_is_admin_',
];

// Prefixes that indicate user-specific cached data
const USER_CACHE_PREFIXES = [
  CACHE_PREFIX,           // eco_cache_*
];

interface ClearUserStateOptions {
  fullSessionClear?: boolean;
}

/**
 * Get the last active user ID from localStorage
 */
export function getLastActiveUserId(): string | null {
  try {
    return localStorage.getItem(LAST_USER_KEY);
  } catch {
    return null;
  }
}

/**
 * Set the current active user ID
 */
export function setLastActiveUserId(userId: string): void {
  try {
    localStorage.setItem(LAST_USER_KEY, userId);
  } catch {}
}

/**
 * Detect if the current user is different from the last active user.
 * If so, wipe all previous user's local state.
 * Returns true if a user switch was detected and cleanup was performed.
 */
export function detectAndHandleUserSwitch(newUserId: string): boolean {
  const lastUserId = getLastActiveUserId();
  
  // Same user or first login — no cleanup needed
  if (lastUserId === newUserId) {
    return false;
  }

  // Different user detected — wipe everything from previous user
  console.log('[UserIsolation] User switch detected:', 
    lastUserId?.slice(0, 8) || 'none', '→', newUserId.slice(0, 8));
  
  clearAllUserState({ fullSessionClear: false });
  setLastActiveUserId(newUserId);
  return true;
}

/**
 * Nuclear cleanup — removes ALL user-specific data from local storage.
 * Called on logout and on user switch.
 */
export function clearAllUserState(options: ClearUserStateOptions = {}): void {
  const { fullSessionClear = true } = options;

  try {
    // 1. Remove known user-specific keys
    for (const key of USER_SPECIFIC_KEYS) {
      localStorage.removeItem(key);
    }

    // 2. Remove all cache entries (eco_cache_*)
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      if (USER_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        keysToRemove.push(key);
        continue;
      }

      for (const prefix of USER_CACHE_PREFIXES) {
        if (key.startsWith(prefix)) {
          keysToRemove.push(key);
          break;
        }
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));

    // 3. Reset notification identity and session guards
    resetOneSignalState();

    if (fullSessionClear) {
      sessionStorage.clear();
    }

    console.log('[UserIsolation] All user state cleared');
  } catch (e) {
    console.error('[UserIsolation] Error clearing state:', e);
  }
}
