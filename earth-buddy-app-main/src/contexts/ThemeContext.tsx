import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  effectiveTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark'); // Default to dark
  const [effectiveTheme, setEffectiveTheme] = useState<'light' | 'dark'>('dark');
  const [mounted, setMounted] = useState(false);

  // Load theme preference
  useEffect(() => {
    const loadTheme = async () => {
      // Try to load from Supabase user profile first
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('preferences')
          .eq('id', user.id)
          .single();
        
        const prefs = profile?.preferences as Record<string, any> | null;
        if (prefs && typeof prefs === 'object' && 'theme' in prefs) {
          setThemeState(prefs.theme as Theme);
          setMounted(true);
          return;
        }
      }
      
      // Fallback to localStorage, default to dark if not found
      const stored = localStorage.getItem('theme') as Theme;
      if (stored) {
        setThemeState(stored);
      } else {
        setThemeState('dark');
      }
      setMounted(true);
    };
    
    loadTheme();
  }, []);

  // Apply theme changes
  useEffect(() => {
    const applyTheme = () => {
      const root = window.document.documentElement;
      
      let applied: 'light' | 'dark' = 'light';
      
      if (theme === 'system') {
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        applied = systemTheme;
      } else {
        applied = theme;
      }
      
      root.classList.remove('light', 'dark');
      root.classList.add(applied);
      setEffectiveTheme(applied);
    };
    
    applyTheme();
    
    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const setTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Save to Supabase if user is logged in
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('preferences')
        .eq('id', user.id)
        .single();
      
      const currentPrefs = (profile?.preferences as Record<string, any>) || {};
      
      await supabase
        .from('profiles')
        .update({
          preferences: {
            ...(typeof currentPrefs === 'object' ? currentPrefs : {}),
            theme: newTheme,
          },
        })
        .eq('id', user.id);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, effectiveTheme }}>
      {mounted ? children : null}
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
