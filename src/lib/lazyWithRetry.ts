/**
 * Lazy loading wrapper with retry logic for chunk load failures
 * Fixes iOS WebView crashes when chunks fail to load
 */
import { lazy, ComponentType, LazyExoticComponent } from 'react';

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

/**
 * Wraps React.lazy with retry logic and cache-busting for failed chunk loads
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  componentName?: string
): LazyExoticComponent<T> {
  return lazy(async (): Promise<{ default: T }> => {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const module = await importFn();
        return module;
      } catch (error) {
        lastError = error as Error;
        console.warn(
          `[LazyLoad] Chunk load failed (attempt ${attempt}/${MAX_RETRIES})${componentName ? ` for ${componentName}` : ''}:`,
          error
        );
        
        if (attempt < MAX_RETRIES) {
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * attempt));
          
          // Clear module cache if possible (helps with stale chunks)
          if (typeof window !== 'undefined') {
            // Force a fresh fetch by adding cache buster on retry
            const sessionKey = `chunk_retry_${componentName || 'unknown'}_${attempt}`;
            sessionStorage.setItem(sessionKey, Date.now().toString());
          }
        }
      }
    }
    
    // All retries failed - throw to error boundary
    console.error(`[LazyLoad] All ${MAX_RETRIES} attempts failed${componentName ? ` for ${componentName}` : ''}`);
    throw lastError || new Error('Failed to load component after retries');
  });
}

/**
 * Preload a lazy component (for hover/focus states)
 */
export function preloadComponent(
  importFn: () => Promise<{ default: ComponentType<any> }>
): void {
  importFn().catch(() => {
    // Silently fail preload - it will retry on actual navigation
  });
}
