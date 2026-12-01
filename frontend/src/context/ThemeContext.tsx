import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ColorTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'selahtech-theme';

interface ThemeContextValue {
  currentTheme: ColorTheme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ColorTheme | null {
  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : null;
  } catch {
    return null; // storage can be blocked (private mode); the toggle still works for this visit
  }
}

function detectSystemTheme(): ColorTheme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Remembers the visitor's choice; until they choose, the theme follows their phone/computer setting. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [currentTheme, setCurrentTheme] = useState<ColorTheme>(() => readStoredTheme() ?? detectSystemTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = currentTheme;
  }, [currentTheme]);

  useEffect(() => {
    const systemThemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!systemThemeQuery) return;
    const followSystemUnlessChosen = (changeEvent: MediaQueryListEvent) => {
      if (!readStoredTheme()) setCurrentTheme(changeEvent.matches ? 'dark' : 'light');
    };
    systemThemeQuery.addEventListener('change', followSystemUnlessChosen);
    return () => systemThemeQuery.removeEventListener('change', followSystemUnlessChosen);
  }, []);

  const toggleTheme = useCallback(() => {
    setCurrentTheme((previousTheme) => {
      const nextTheme: ColorTheme = previousTheme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        /* ignore */
      }
      return nextTheme;
    });
  }, []);

  const contextValue = useMemo(() => ({ currentTheme, toggleTheme }), [currentTheme, toggleTheme]);
  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const themeContext = useContext(ThemeContext);
  if (!themeContext) throw new Error('useTheme must be used inside ThemeProvider');
  return themeContext;
}
