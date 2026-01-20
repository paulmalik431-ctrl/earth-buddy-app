/**
 * Lightweight Performance Logger
 * 
 * Tracks key performance metrics without adding overhead.
 * All timing uses performance.now() for sub-millisecond precision.
 */

interface PerfMark {
  name: string;
  timestamp: number;
  elapsed?: number;
}

interface NetworkLog {
  url: string;
  method: string;
  status: number | 'timeout' | 'error';
  durationMs: number;
  timestamp: string;
}

interface AdLog {
  event: 'init' | 'load' | 'show' | 'closed' | 'fail';
  adType: 'banner' | 'interstitial' | 'rewarded';
  durationMs?: number;
  error?: string;
  timestamp: string;
}

class PerfLogger {
  private static instance: PerfLogger;
  private marks: Map<string, PerfMark> = new Map();
  private networkLogs: NetworkLog[] = [];
  private adLogs: AdLog[] = [];
  private appStartTime: number = 0;
  private enabled: boolean = true;
  private maxLogs: number = 100;

  private constructor() {
    // Record app start immediately
    this.appStartTime = performance.now();
    this.mark('app_start');
    
    // Global error handlers
    this.setupErrorHandlers();
  }

  static getInstance(): PerfLogger {
    if (!PerfLogger.instance) {
      PerfLogger.instance = new PerfLogger();
    }
    return PerfLogger.instance;
  }

  private setupErrorHandlers(): void {
    // Catch unhandled promise rejections (potential hangs)
    window.addEventListener('unhandledrejection', (event) => {
      console.error('[Perf] Unhandled promise rejection:', event.reason);
      this.mark('unhandled_rejection');
    });

    // Catch global errors
    window.addEventListener('error', (event) => {
      console.error('[Perf] Global error:', event.message);
      this.mark('global_error');
    });
  }

  /**
   * Mark a performance checkpoint
   */
  mark(name: string): void {
    if (!this.enabled) return;
    
    const now = performance.now();
    const mark: PerfMark = {
      name,
      timestamp: now,
      elapsed: now - this.appStartTime,
    };
    
    this.marks.set(name, mark);
    
    // Log key milestones
    const keyMarks = ['app_start', 'first_render', 'first_paint', 'data_ready', 'interactive'];
    if (keyMarks.includes(name)) {
      console.log(`[Perf] ${name}: ${mark.elapsed?.toFixed(0)}ms`);
    }
  }

  /**
   * Log a network request with duration
   */
  logNetwork(
    url: string,
    method: string,
    status: number | 'timeout' | 'error',
    durationMs: number
  ): void {
    if (!this.enabled) return;
    
    const log: NetworkLog = {
      url: this.truncateUrl(url),
      method,
      status,
      durationMs,
      timestamp: new Date().toISOString(),
    };
    
    this.networkLogs.push(log);
    if (this.networkLogs.length > this.maxLogs) {
      this.networkLogs.shift();
    }
    
    // Log slow or failed requests
    if (status === 'timeout' || status === 'error' || durationMs > 3000) {
      console.warn(`[Perf] Slow/failed network: ${method} ${log.url} ${status} ${durationMs}ms`);
    }
  }

  /**
   * Log ad events
   */
  logAd(
    event: AdLog['event'],
    adType: AdLog['adType'],
    durationMs?: number,
    error?: string
  ): void {
    if (!this.enabled) return;
    
    const log: AdLog = {
      event,
      adType,
      durationMs,
      error,
      timestamp: new Date().toISOString(),
    };
    
    this.adLogs.push(log);
    if (this.adLogs.length > this.maxLogs) {
      this.adLogs.shift();
    }
    
    console.log(`[Perf] Ad ${event}: ${adType}${durationMs ? ` ${durationMs}ms` : ''}${error ? ` error: ${error}` : ''}`);
  }

  /**
   * Get time since app start
   */
  timeSinceStart(): number {
    return performance.now() - this.appStartTime;
  }

  /**
   * Get all performance marks
   */
  getMarks(): Map<string, PerfMark> {
    return new Map(this.marks);
  }

  /**
   * Get network logs
   */
  getNetworkLogs(): NetworkLog[] {
    return [...this.networkLogs];
  }

  /**
   * Get ad logs
   */
  getAdLogs(): AdLog[] {
    return [...this.adLogs];
  }

  /**
   * Get summary report
   */
  getReport(): object {
    const marks: Record<string, number> = {};
    this.marks.forEach((mark, name) => {
      marks[name] = Math.round(mark.elapsed || 0);
    });

    return {
      marks,
      networkRequestCount: this.networkLogs.length,
      slowRequests: this.networkLogs.filter(l => l.durationMs > 3000).length,
      failedRequests: this.networkLogs.filter(l => l.status === 'error' || l.status === 'timeout').length,
      adEvents: this.adLogs.length,
    };
  }

  private truncateUrl(url: string): string {
    try {
      const u = new URL(url);
      return u.pathname.slice(0, 50);
    } catch {
      return url.slice(0, 50);
    }
  }

  /**
   * Enable/disable logging
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }
}

// Export singleton instance
export const perfLogger = PerfLogger.getInstance();

// Convenience exports
export const markPerf = (name: string) => perfLogger.mark(name);
export const logNetworkPerf = (
  url: string,
  method: string,
  status: number | 'timeout' | 'error',
  durationMs: number
) => perfLogger.logNetwork(url, method, status, durationMs);
export const logAdPerf = (
  event: AdLog['event'],
  adType: AdLog['adType'],
  durationMs?: number,
  error?: string
) => perfLogger.logAd(event, adType, durationMs, error);
