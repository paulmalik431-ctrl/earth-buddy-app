/**
 * OneSignal Core - SINGLE SOURCE OF TRUTH for push initialization
 * 
 * CRITICAL: This module handles ALL OneSignal initialization.
 * No other file should call median.onesignal.register() directly.
 * 
 * The OneSignal App ID is configured in Median Dashboard, NOT in web code.
 * This code only triggers the native SDK registration.
 */

// ============= SINGLETON STATE =============
let initState: 'idle' | 'pending' | 'success' | 'failed' = 'idle';
let playerId: string | null = null;
let initPromise: Promise<boolean> | null = null;

// Storage keys
const STORAGE_KEYS = {
  INIT_SUCCESS: 'onesignal_v2_init',
  LAST_ATTEMPT: 'onesignal_v2_last_attempt',
  PLAYER_ID: 'onesignal_v2_player_id',
  EXTERNAL_USER_SET: 'onesignal_v2_ext_user',
  RETRY_COUNT: 'onesignal_v2_retry_count',
} as const;

// Backoff config
const MAX_RETRIES = 3;
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

// ============= ENVIRONMENT DETECTION =============
export const isInWrapperApp = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('median') || ua.includes('gonative');
};

export const isEmulatorOrAppetize = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('appetize') || ua.includes('emulator') || ua.includes('sdk_gphone');
};

const getMedianBridge = () => {
  if (typeof window === 'undefined') return null;
  return (window as any).median;
};

// ============= LOGGING =============
const isDev = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || window.location.hostname.includes('lovableproject'));

const log = (msg: string, data?: unknown) => {
  const prefix = '[OneSignal]';
  if (data !== undefined) {
    console.log(`${prefix} ${msg}`, data);
  } else {
    console.log(`${prefix} ${msg}`);
  }
};

// ============= CORE INITIALIZATION =============
/**
 * Initialize OneSignal - Call this ONCE on app startup.
 * Returns cached result if already initialized.
 * Has built-in deduplication and 24hr cooldown on failures.
 */
export const initializeOneSignal = async (): Promise<boolean> => {
  // Return cached promise if init in progress
  if (initPromise) {
    return initPromise;
  }

  // Return cached result if already done
  if (initState === 'success') {
    return true;
  }

  // Not in wrapper app - no native push possible
  if (!isInWrapperApp()) {
    log('Not in wrapper app - native push unavailable');
    initState = 'failed';
    return false;
  }

  // Warn about emulator limitations
  if (isEmulatorOrAppetize()) {
    console.warn('[OneSignal] Running in emulator/Appetize - push may be unreliable. Test on physical device.');
  }

  // Check if already successfully initialized (persisted)
  const storedSuccess = localStorage.getItem(STORAGE_KEYS.INIT_SUCCESS);
  const storedPlayerId = localStorage.getItem(STORAGE_KEYS.PLAYER_ID);
  if (storedSuccess === 'true' && storedPlayerId) {
    playerId = storedPlayerId;
    initState = 'success';
    log('Init success (cached)', { playerId: maskId(playerId) });
    return true;
  }

  // Check cooldown after failures
  const lastAttempt = parseInt(localStorage.getItem(STORAGE_KEYS.LAST_ATTEMPT) || '0', 10);
  const retryCount = parseInt(localStorage.getItem(STORAGE_KEYS.RETRY_COUNT) || '0', 10);
  const elapsed = Date.now() - lastAttempt;

  if (retryCount >= MAX_RETRIES && elapsed < COOLDOWN_MS) {
    const hoursLeft = Math.ceil((COOLDOWN_MS - elapsed) / (60 * 60 * 1000));
    log(`In cooldown period (${hoursLeft}h remaining) - skipping init`);
    initState = 'failed';
    return false;
  }

  // Reset retry count if cooldown passed
  if (elapsed >= COOLDOWN_MS) {
    localStorage.setItem(STORAGE_KEYS.RETRY_COUNT, '0');
  }

  // Start initialization
  initPromise = doInit();
  return initPromise;
};

async function doInit(): Promise<boolean> {
  initState = 'pending';
  log('Init started');
  localStorage.setItem(STORAGE_KEYS.LAST_ATTEMPT, Date.now().toString());

  try {
    const median = getMedianBridge();
    
    if (!median) {
      log('Median bridge not available');
      incrementRetryCount();
      initState = 'failed';
      return false;
    }

    // Trigger registration - OneSignal App ID is in Median dashboard
    if (median.onesignal?.register) {
      log('Triggering native registration...');
      median.onesignal.register();
    } else {
      log('onesignal.register not available');
      incrementRetryCount();
      initState = 'failed';
      return false;
    }

    // Wait for native SDK to complete (with timeout)
    const info = await getInfoWithTimeout(5000);
    
    if (info?.playerId) {
      playerId = info.playerId;
      initState = 'success';
      localStorage.setItem(STORAGE_KEYS.INIT_SUCCESS, 'true');
      localStorage.setItem(STORAGE_KEYS.PLAYER_ID, playerId);
      localStorage.setItem(STORAGE_KEYS.RETRY_COUNT, '0');
      
      log('Init complete', {
        playerId: maskId(playerId),
        hasToken: !!info.pushToken,
      });
      return true;
    } else {
      log('No player ID received - registration may be pending');
      incrementRetryCount();
      initState = 'failed';
      return false;
    }
  } catch (error) {
    console.error('[OneSignal] Init error:', error);
    incrementRetryCount();
    initState = 'failed';
    return false;
  } finally {
    initPromise = null;
  }
}

function incrementRetryCount(): void {
  const current = parseInt(localStorage.getItem(STORAGE_KEYS.RETRY_COUNT) || '0', 10);
  localStorage.setItem(STORAGE_KEYS.RETRY_COUNT, (current + 1).toString());
}

// ============= INFO RETRIEVAL =============
interface OneSignalInfo {
  playerId?: string;
  pushToken?: string;
  subscribed?: boolean;
}

function getInfoWithTimeout(timeoutMs: number): Promise<OneSignalInfo | null> {
  return new Promise((resolve) => {
    const median = getMedianBridge();
    
    if (!median?.onesignal?.onesignalInfo) {
      resolve(null);
      return;
    }

    const timeout = setTimeout(() => {
      log('Info request timed out');
      resolve(null);
    }, timeoutMs);

    try {
      median.onesignal.onesignalInfo((info: any) => {
        clearTimeout(timeout);
        resolve({
          playerId: info?.oneSignalUserId,
          pushToken: info?.oneSignalPushToken,
          subscribed: info?.oneSignalSubscribed,
        });
      });
    } catch {
      clearTimeout(timeout);
      resolve(null);
    }
  });
}

export const getOneSignalInfo = async (): Promise<OneSignalInfo | null> => {
  if (playerId) {
    return { playerId };
  }
  return getInfoWithTimeout(3000);
};

// ============= USER LINKING =============
let externalUserSetThisSession = false;

export const setExternalUserId = (userId: string): void => {
  if (externalUserSetThisSession) return;
  if (!isInWrapperApp()) return;

  const median = getMedianBridge();
  if (median?.onesignal?.externalUserId) {
    median.onesignal.externalUserId({ visitorId: userId });
    externalUserSetThisSession = true;
    localStorage.setItem(STORAGE_KEYS.EXTERNAL_USER_SET, userId);
    log('External user ID set');
  }
};

export const addTags = (tags: Record<string, string>): void => {
  if (!isInWrapperApp()) return;

  const median = getMedianBridge();
  if (median?.onesignal?.tags?.set) {
    median.onesignal.tags.set({ tags });
  }
};

// ============= UTILITIES =============
function maskId(id: string): string {
  if (!id || id.length < 8) return '***';
  return id.slice(0, 4) + '...' + id.slice(-4);
}

export const getPlayerId = (): string | null => playerId;
export const isInitialized = (): boolean => initState === 'success';
export const getInitState = (): string => initState;

/**
 * Reset all OneSignal state - for debugging or when user requests "Reset notifications"
 */
export const resetOneSignalState = (): void => {
  initState = 'idle';
  playerId = null;
  initPromise = null;
  externalUserSetThisSession = false;
  
  Object.values(STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
  
  log('State reset - next init will start fresh');
};
