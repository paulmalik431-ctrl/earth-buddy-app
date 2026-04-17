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

// Session key (prevents spam retries during a single WebView session)
const SESSION_KEYS = {
  ATTEMPTED: 'onesignal_v2_attempted_this_session',
} as const;

// Backoff config
const MAX_RETRIES = 3;
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
const BRIDGE_WAIT_MS = 4000;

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
export type PushLogEntry = { at: number; message: string; data?: string };
export type PushInitError = { at: number; code: string; message: string };

let pushLogs: PushLogEntry[] = [];
let lastInitError: PushInitError | null = null;

function addPushLog(message: string, data?: unknown) {
  try {
    const entry: PushLogEntry = {
      at: Date.now(),
      message,
      data: data === undefined ? undefined : safeStringify(data),
    };
    pushLogs.push(entry);
    if (pushLogs.length > 200) pushLogs = pushLogs.slice(-200);
  } catch {
    // ignore
  }
}

function setLastInitError(code: string, message: string) {
  lastInitError = { at: Date.now(), code, message };
}

const log = (msg: string, data?: unknown) => {
  addPushLog(msg, data);
  const prefix = '[OneSignal]';
  if (data !== undefined) console.log(`${prefix} ${msg}`, data);
  else console.log(`${prefix} ${msg}`);
};

// ============= CORE INITIALIZATION =============
/**
 * Initialize OneSignal - Call this once on app startup.
 * - Dedupes concurrent calls
 * - Avoids repeated init attempts within the same WebView session
 * - Applies 24hr cooldown after repeated failures
 */
export const initializeOneSignal = async (): Promise<boolean> => {
  if (initPromise) return initPromise;
  if (initState === 'success') return true;

  if (!isInWrapperApp()) {
    log('Not in wrapper app - native push unavailable');
    setLastInitError('not_in_wrapper', 'Not in wrapper app - native push unavailable');
    initState = 'failed';
    return false;
  }

  if (isEmulatorOrAppetize()) {
    console.warn('[OneSignal] Running in emulator/Appetize - push may be unreliable. Test on physical device.');
  }

  // If previously successful, reuse cached success
  const storedSuccess = localStorage.getItem(STORAGE_KEYS.INIT_SUCCESS);
  const storedPlayerId = localStorage.getItem(STORAGE_KEYS.PLAYER_ID);
  if (storedSuccess === 'true' && storedPlayerId) {
    playerId = storedPlayerId;
    initState = 'success';
    log('Init success (cached)', { playerId: maskId(playerId) });
    return true;
  }

  // Prevent repeated calls in same session (reduces TOO_MANY_REGISTRATIONS risk)
  if (sessionStorage.getItem(SESSION_KEYS.ATTEMPTED) === 'true') {
    log('Init already attempted this session - skipping');
    setLastInitError('attempted_this_session', 'Init already attempted this session - skipping');
    return false;
  }

  // Check cooldown after failures
  const lastAttempt = parseInt(localStorage.getItem(STORAGE_KEYS.LAST_ATTEMPT) || '0', 10);
  const retryCount = parseInt(localStorage.getItem(STORAGE_KEYS.RETRY_COUNT) || '0', 10);
  const elapsed = Date.now() - lastAttempt;

  if (retryCount >= MAX_RETRIES && elapsed < COOLDOWN_MS) {
    const hoursLeft = Math.ceil((COOLDOWN_MS - elapsed) / (60 * 60 * 1000));
    log(`In cooldown period (${hoursLeft}h remaining) - skipping init`);
    setLastInitError('cooldown', `In cooldown period (${hoursLeft}h remaining) - skipping init`);
    initState = 'failed';
    return false;
  }

  if (elapsed >= COOLDOWN_MS) {
    localStorage.setItem(STORAGE_KEYS.RETRY_COUNT, '0');
  }

  initPromise = doInit();
  return initPromise;
};

async function doInit(): Promise<boolean> {
  initState = 'pending';
  sessionStorage.setItem(SESSION_KEYS.ATTEMPTED, 'true');

  log('Init started');
  localStorage.setItem(STORAGE_KEYS.LAST_ATTEMPT, Date.now().toString());

  try {
    const median = await waitForMedianOnesignal(BRIDGE_WAIT_MS);

    if (!median?.onesignal?.register) {
      log('Median onesignal.register not available');
      setLastInitError('bridge_missing', 'Median onesignal.register not available');
      incrementRetryCount();
      initState = 'failed';
      return false;
    }

    log('Triggering native registration...');
    median.onesignal.register();

    const info = await getInfoWithTimeout(8000);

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
    }

    log('No player ID received - registration may still be pending');
    setLastInitError('no_player_id', 'No OneSignal user id received from onesignalInfo callback');
    incrementRetryCount();
    initState = 'failed';
    return false;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[OneSignal] Init error:', error);
    setLastInitError('exception', msg);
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

async function waitForMedianOnesignal(timeoutMs: number): Promise<any | null> {
  const start = Date.now();
  const delays = [0, 100, 250, 500, 1000, 1000, 1000];

  for (const delay of delays) {
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const median = getMedianBridge();
    if (median?.onesignal?.register) return median;
    if (Date.now() - start > timeoutMs) break;
  }

  return getMedianBridge();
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
  if (playerId) return { playerId };
  return getInfoWithTimeout(3000);
};

// ============= USER LINKING =============
let lastExternalUserId: string | null = null;

export const setExternalUserId = (userId: string): void => {
  if (!isInWrapperApp()) return;
  // Allow re-setting if user changed (e.g. logout → login as different user)
  if (lastExternalUserId === userId) return;

  const median = getMedianBridge();
  if (median?.onesignal?.externalUserId) {
    median.onesignal.externalUserId({ visitorId: userId });
    lastExternalUserId = userId;
    localStorage.setItem(STORAGE_KEYS.EXTERNAL_USER_SET, userId);
    log('External user ID set', { userId: maskId(userId) });
  } else {
    log('Cannot set external user ID - bridge not available');
  }

  // Also set as a tag for tag-based push targeting
  addTags({ uid: userId });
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

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    try {
      return String(value);
    } catch {
      return '[unserializable]';
    }
  }
}

export const getPlayerId = (): string | null => playerId;
export const isInitialized = (): boolean => initState === 'success';
export const getInitState = (): string => initState;

export const getRecentPushLogs = (limit = 50): PushLogEntry[] => pushLogs.slice(-limit);
export const clearPushLogs = (): void => {
  pushLogs = [];
  lastInitError = null;
};
export const getLastPushInitError = (): PushInitError | null => lastInitError;

export const getPushDiagnosticsSnapshot = () => {
  const hasWindow = typeof window !== 'undefined';
  const median = hasWindow ? (window as any).median : null;

  const cachedPlayerId = hasWindow ? localStorage.getItem(STORAGE_KEYS.PLAYER_ID) : null;
  const attemptedThisSession = hasWindow
    ? sessionStorage.getItem(SESSION_KEYS.ATTEMPTED) === 'true'
    : false;

  const retryCount = hasWindow
    ? parseInt(localStorage.getItem(STORAGE_KEYS.RETRY_COUNT) || '0', 10)
    : 0;

  const lastAttempt = hasWindow
    ? parseInt(localStorage.getItem(STORAGE_KEYS.LAST_ATTEMPT) || '0', 10)
    : 0;

  const elapsed = lastAttempt ? Date.now() - lastAttempt : Number.POSITIVE_INFINITY;
  const cooldownRemainingMinutes =
    retryCount >= MAX_RETRIES && elapsed < COOLDOWN_MS
      ? Math.ceil((COOLDOWN_MS - elapsed) / 60000)
      : 0;

  return {
    initState,
    isInWrapperApp: isInWrapperApp(),
    isEmulatorOrAppetize: isEmulatorOrAppetize(),
    cachedPlayerId,
    attemptedThisSession,
    retryCount,
    lastAttempt,
    cooldownRemainingMinutes,
    bridge: {
      hasMedian: !!median,
      hasOneSignal: !!median?.onesignal,
      hasRegister: !!median?.onesignal?.register,
      hasInfo: !!median?.onesignal?.onesignalInfo,
    },
  };
};

/**
 * Reset all OneSignal state - for debugging or when user requests "Reset notifications"
 */
export const resetOneSignalState = (): void => {
  initState = 'idle';
  playerId = null;
  initPromise = null;
  lastExternalUserId = null;

  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });
  sessionStorage.removeItem(SESSION_KEYS.ATTEMPTED);

  log('State reset - next init will start fresh');
};
