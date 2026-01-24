/**
 * STARTUP PROFILER
 * 
 * Lightweight performance profiler that tracks startup timing.
 * Logs the duration of each critical step to identify bottlenecks.
 * 
 * USAGE:
 * - Call startupProfiler.mark('step_name') at each step
 * - Call startupProfiler.report() to see results
 */

interface TimingEntry {
  name: string;
  start: number;
  end?: number;
  duration?: number;
}

class StartupProfiler {
  private static instance: StartupProfiler;
  private bootTime: number;
  private timings: Map<string, TimingEntry> = new Map();
  private marks: Map<string, number> = new Map();
  private reported: boolean = false;

  private constructor() {
    this.bootTime = performance.now();
    this.mark('app_boot_start');
  }

  static getInstance(): StartupProfiler {
    if (!StartupProfiler.instance) {
      StartupProfiler.instance = new StartupProfiler();
    }
    return StartupProfiler.instance;
  }

  /**
   * Mark a single point in time
   */
  mark(name: string): void {
    const now = performance.now();
    this.marks.set(name, now);
    
    // Log immediately for visibility
    const elapsed = now - this.bootTime;
    console.log(`[Startup] ${name}: +${elapsed.toFixed(0)}ms`);
  }

  /**
   * Start timing a section
   */
  start(name: string): void {
    const now = performance.now();
    this.timings.set(name, { name, start: now });
  }

  /**
   * End timing a section
   */
  end(name: string): void {
    const entry = this.timings.get(name);
    if (entry) {
      entry.end = performance.now();
      entry.duration = entry.end - entry.start;
      console.log(`[Startup] ${name}: ${entry.duration.toFixed(0)}ms`);
    }
  }

  /**
   * Get time since boot
   */
  timeSinceBoot(): number {
    return performance.now() - this.bootTime;
  }

  /**
   * Generate final report - call once when app is interactive
   */
  report(): void {
    if (this.reported) return;
    this.reported = true;

    const totalTime = this.timeSinceBoot();
    
    console.group('[Startup Report]');
    console.log(`Total time to interactive: ${totalTime.toFixed(0)}ms`);
    
    // Convert marks to sorted list
    const sortedMarks = Array.from(this.marks.entries())
      .map(([name, time]) => ({ name, elapsed: time - this.bootTime }))
      .sort((a, b) => a.elapsed - b.elapsed);
    
    console.table(sortedMarks.map(m => ({
      Step: m.name,
      'Time (ms)': Math.round(m.elapsed),
    })));

    // Find slowest intervals
    const intervals: { from: string; to: string; duration: number }[] = [];
    for (let i = 1; i < sortedMarks.length; i++) {
      intervals.push({
        from: sortedMarks[i - 1].name,
        to: sortedMarks[i].name,
        duration: sortedMarks[i].elapsed - sortedMarks[i - 1].elapsed,
      });
    }
    
    const slowest = intervals.sort((a, b) => b.duration - a.duration).slice(0, 3);
    console.log('\n🐢 Top 3 Slowest Intervals:');
    slowest.forEach((s, i) => {
      console.log(`  ${i + 1}. ${s.from} → ${s.to}: ${Math.round(s.duration)}ms`);
    });

    // Timed sections
    if (this.timings.size > 0) {
      console.log('\n⏱️ Timed Sections:');
      const timedSections = Array.from(this.timings.values())
        .filter(t => t.duration !== undefined)
        .sort((a, b) => (b.duration || 0) - (a.duration || 0));
      
      timedSections.forEach(t => {
        console.log(`  ${t.name}: ${Math.round(t.duration || 0)}ms`);
      });
    }

    console.groupEnd();
  }

  /**
   * Get raw data for external analysis
   */
  getData(): { marks: Record<string, number>; timings: Record<string, number> } {
    const marks: Record<string, number> = {};
    this.marks.forEach((time, name) => {
      marks[name] = Math.round(time - this.bootTime);
    });

    const timings: Record<string, number> = {};
    this.timings.forEach((entry, name) => {
      if (entry.duration) {
        timings[name] = Math.round(entry.duration);
      }
    });

    return { marks, timings };
  }
}

// Export singleton
export const startupProfiler = StartupProfiler.getInstance();

// Convenience functions
export const markStartup = (name: string) => startupProfiler.mark(name);
export const startTiming = (name: string) => startupProfiler.start(name);
export const endTiming = (name: string) => startupProfiler.end(name);
export const reportStartup = () => startupProfiler.report();
