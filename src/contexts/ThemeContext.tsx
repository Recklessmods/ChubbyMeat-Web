import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { type ThemeOption } from '../constants/themes';

type Theme = ThemeOption;

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  actualTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [theme, setThemeState] = useState<Theme>('light');
  const [actualTheme, setActualTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadThemePreference();
  }, [user?.id]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const applyActualTheme = () => {
      const htmlElement = document.documentElement;
      htmlElement.classList.remove('light', 'dark');
      htmlElement.classList.add(actualTheme);
    };

    applyActualTheme();
  }, [actualTheme]);

  const loadThemePreference = async () => {
    try {
      if (!user?.id) {
        const savedTheme = localStorage.getItem('theme') as Theme | null;
        if (savedTheme) {
          setThemeState(savedTheme);
        }
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('user_settings')
        .select('theme')
        .eq('user_id', user.id)
        .maybeSingle();

      const userTheme = (data?.theme as Theme) || 'light';
      setThemeState(userTheme);
      localStorage.setItem('theme', userTheme);
    } catch (error) {
      console.error('Failed to load theme:', error);
      const savedTheme = localStorage.getItem('theme') as Theme | null;
      if (savedTheme) {
        setThemeState(savedTheme);
      }
    } finally {
      setLoading(false);
    }
  };

  const applyTheme = (newTheme: Theme) => {
    const actualThemeToApply: 'light' | 'dark' = newTheme as 'light' | 'dark';
    setActualTheme(actualThemeToApply);
    localStorage.setItem('theme', newTheme);
  };

  const setTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    applyTheme(newTheme);

    if (user?.id) {
      try {
        await supabase
          .from('user_settings')
          .upsert({
            user_id: user.id,
            theme: newTheme,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' });
      } catch (error) {
        console.error('Failed to save theme:', error);
      }
    }
  };

  if (loading) {
    return <>{children}</>;
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, actualTheme }}>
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
