import React, { createContext, useContext, useEffect, useState } from 'react';

export type SiteTheme = 'sunset' | 'editorial' | 'cobalt';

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
const THEME_ORDER: SiteTheme[] = ['sunset', 'editorial', 'cobalt'];

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<SiteTheme>(() => {
    if (typeof window === 'undefined') return 'sunset';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'editorial' || saved === 'cobalt') return saved;
    return 'sunset';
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
  const toggleTheme = () =>
    setThemeState((prev) => {
      const idx = THEME_ORDER.indexOf(prev);
      return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    });

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useSiteTheme() {
  return useContext(ThemeContext);
}
