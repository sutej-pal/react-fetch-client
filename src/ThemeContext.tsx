import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getInitialTheme, STORAGE_KEY, Theme, ThemeContext, ThemeContextValue } from './theme';

const THEME_SWITCH_CLASS = 'theme-switching';

function suppressTransitionsDuringThemeSwitch() {
  if (globalThis.window === undefined) {
    return;
  }

  const root = document.documentElement;
  root.classList.add(THEME_SWITCH_CLASS);

  globalThis.requestAnimationFrame(() => {
    globalThis.requestAnimationFrame(() => {
      root.classList.remove(THEME_SWITCH_CLASS);
    });
  });
}

export function ThemeProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    suppressTransitionsDuringThemeSwitch();
    setTheme((prev) => {
      if (prev === 'dark') {
        return 'light';
      }
      return 'dark';
    });
  }, []);

  const value: ThemeContextValue = useMemo(() => {
    return { theme, setTheme, toggleTheme };
  }, [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
