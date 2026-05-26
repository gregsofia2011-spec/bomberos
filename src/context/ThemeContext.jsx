import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const DEFAULT_THEME = {
  sidebarColor: '#991b1b',
  accentColor:  '#dc2626',
  mode:         'light',
  logoUrl:      null,
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('inparques_theme');
      return saved ? { ...DEFAULT_THEME, ...JSON.parse(saved) } : DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  });

  useEffect(() => {
    // Guardar en localStorage
    localStorage.setItem('inparques_theme', JSON.stringify(theme));

    // Aplicar variables CSS globales
    const root = document.documentElement;
    root.style.setProperty('--sidebar-color', theme.sidebarColor);
    root.style.setProperty('--accent-color',  theme.accentColor);

    // Alternar data-theme para dark mode CSS
    root.setAttribute('data-theme', theme.mode);
  }, [theme]);

  const updateTheme = (updates) =>
    setTheme(prev => ({ ...prev, ...updates }));

  const resetTheme = () => setTheme(DEFAULT_THEME);

  return (
    <ThemeContext.Provider value={{ theme, updateTheme, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
