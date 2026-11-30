/**
 * ThemeContext.jsx
 * Toggle tema Gelap / Terang untuk seluruh aplikasi F-POS26.
 * Menyimpan preferensi di localStorage agar persisten antar sesi.
 *
 * Gelap: Charcoal hitam (#2c2a2e) + purple muted (#7a6e8a) + golden yellow (#e8b84b)
 * Terang: Cream hangat (#f5efe6) + forest green (#2d4a3e) + coral salmon (#e8886e)
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext();

const STORAGE_KEY = 'tokorina_theme';

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'light';
    } catch {
      return 'light';
    }
  });

  const isDark = theme === 'dark';

  // Sync to DOM and localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch { /* ignore */ }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be inside ThemeProvider');
  return ctx;
};
