import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  effectiveTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Get initial theme synchronously to prevent FOUC
const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem('theme') as Theme;
  if (stored) return stored;
  // Default to system preference
  return 'system';
};

const getEffectiveTheme = (theme: Theme): 'light' | 'dark' => {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme;
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Initialize synchronously to prevent flash
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const [effectiveTheme, setEffectiveTheme] = useState<'light' | 'dark'>(() => 
    getEffectiveTheme(getInitialTheme())
  );

  // Apply theme class immediately on mount and changes
  useEffect(() => {
    const root = window.document.documentElement;
    const applied = getEffectiveTheme(theme);
    
    root.classList.remove('light', 'dark');
    root.classList.add(applied);
    setEffectiveTheme(applied);
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        const applied = mediaQuery.matches ? 'dark' : 'light';
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(applied);
        setEffectiveTheme(applied);
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  // Sync with Supabase profile in background (non-blocking)
  useEffect(() => {
    const syncWithProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('preferences')
            .eq('id', user.id)
            .single();
          
          const prefs = profile?.preferences as Record<string, unknown> | null;
          if (prefs && typeof prefs === 'object' && 'theme' in prefs) {
            const profileTheme = prefs.theme as Theme;
            // Only update if different and no local storage preference
            if (!localStorage.getItem('theme') && profileTheme !== theme) {
              setThemeState(profileTheme);
              localStorage.setItem('theme', profileTheme);
            }
          }
        }
      } catch {
        // Silently fail - not critical
      }
    };
    
    syncWithProfile();
  }, []);

  const setTheme = useCallback(async (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Save to Supabase in background (non-blocking)
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('preferences')
            .eq('id', user.id)
            .single();
          
          const currentPrefs = (profile?.preferences as Record<string, unknown>) || {};
          
          await supabase
            .from('profiles')
            .update({
              preferences: {
                ...(typeof currentPrefs === 'object' ? currentPrefs : {}),
                theme: newTheme,
              },
            })
            .eq('id', user.id);
        } catch {
          // Silently fail - localStorage is the primary source
        }
      }
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, effectiveTheme }}>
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
