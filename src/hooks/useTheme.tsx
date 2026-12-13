import React, { createContext, useContext, useEffect, useState } from 'react';

export type SiteTheme = 'sunset' | 'editorial';

interface ThemeContextValue {
  theme: SiteTheme;
  toggleTheme: () => void;
  setTheme: (t: SiteTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'sunset',
  toggleTheme: () => {},
  setTheme: () => {},
});

const STORAGE_KEY = 'jk_site_theme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<SiteTheme>(() => {
    if (typeof window === 'undefined') return 'sunset';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'editorial' ? 'editorial' : 'sunset';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = (t: SiteTheme) => setThemeState(t);
  const toggleTheme = () => setThemeState((prev) => (prev === 'sunset' ? 'editorial' : 'sunset'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useSiteTheme() {
  return useContext(ThemeContext);
}
