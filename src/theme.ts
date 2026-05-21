import { createContext, useContext } from 'react';

export type Theme = 'light' | 'dark';

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (next: Theme) => void;
  toggleTheme: () => void;
}

export const STORAGE_KEY = 'demo-app-theme';

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function getInitialTheme(): Theme {
  if (globalThis.window === undefined) {
    return 'dark';
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore environments where localStorage is blocked.
  }

  return 'dark';
}

export function useTheme(): ThemeContextValue {
  const contextValue = useContext(ThemeContext);
  if (!contextValue) {
    throw new Error('useTheme must be used within ThemeProvider');
  }

  return contextValue;
}
