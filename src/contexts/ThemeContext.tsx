import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthSession } from '@/hooks/useAuthSession';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  effectiveTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Always default to dark. Ignore device system preference entirely.
const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') return stored;
  // Persist the default so subsequent reads are stable
  try { localStorage.setItem('theme', 'dark'); } catch {}
  return 'dark';
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const { userId } = useAuthSession();

  // Apply theme class on mount and when it changes
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }, [theme]);

  // Sync with Supabase profile in background (non-blocking).
  // Only adopt 'light' or 'dark' — ignore legacy 'system' values.
  useEffect(() => {
    if (!userId) return;

    const syncWithProfile = async () => {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('preferences')
          .eq('id', userId)
          .maybeSingle();

        const prefs = profile?.preferences as Record<string, unknown> | null;
        if (prefs && typeof prefs === 'object' && 'theme' in prefs) {
          const profileTheme = prefs.theme;
          if ((profileTheme === 'light' || profileTheme === 'dark') && profileTheme !== theme) {
            setThemeState(profileTheme);
            localStorage.setItem('theme', profileTheme);
          }
        }
      } catch {
        // Silently fail - not critical
      }
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(syncWithProfile, { timeout: 2500 });
    } else {
      setTimeout(syncWithProfile, 800);
    }
  }, [userId]);

  const setTheme = useCallback(async (newTheme: Theme) => {
    // Guard against legacy 'system' callers
    const safe: Theme = newTheme === 'light' ? 'light' : 'dark';
    setThemeState(safe);
    localStorage.setItem('theme', safe);

    if (!userId) return;

    const save = async () => {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('preferences')
          .eq('id', userId)
          .maybeSingle();

        const currentPrefs = (profile?.preferences as Record<string, unknown>) || {};

        await supabase
          .from('profiles')
          .update({
            preferences: {
              ...(typeof currentPrefs === 'object' ? currentPrefs : {}),
              theme: safe,
            },
          })
          .eq('id', userId);
      } catch {
        // Silently fail - localStorage is the primary source
      }
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(save, { timeout: 2500 });
    } else {
      setTimeout(save, 800);
    }
  }, [userId]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, effectiveTheme: theme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
