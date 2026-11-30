'use client';

// Light / dark theme without a third-party library.
//
// The theme is applied before the first paint by a tiny inline script. That
// script is added to the server-rendered HTML only (useServerInsertedHTML), so
// React never has to create a <script> element in the browser — which is what
// made next-themes print "Encountered a script tag while rendering React
// component" in development.
//
// The choice is kept in localStorage under "theme" (the same key next-themes
// used, so a saved preference carries over): 'light' | 'dark' | 'system'.

import * as React from 'react';
import { useServerInsertedHTML } from 'next/navigation';

export type Theme = 'light' | 'dark' | 'system';

const KEY = 'theme';
const EVENT = 'jet-theme-change';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const SCRIPT =
  `(function(){try{var t=localStorage.getItem('${KEY}');` +
  `var d=t==='dark'||(t!=='light'&&window.matchMedia('${DARK_QUERY}').matches);` +
  `var c=document.documentElement.classList;c.remove('light','dark');c.add(d?'dark':'light')}catch(e){}})()`;

function readTheme(): Theme {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

function subscribeTheme(onChange: () => void) {
  window.addEventListener('storage', onChange); // another tab changed it
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function subscribeSystem(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/** Puts the theme class on <html>; transitions are switched off for a moment so colours do not animate. */
function apply(resolved: 'light' | 'dark') {
  const root = document.documentElement;
  if (root.classList.contains(resolved) && !root.classList.contains(resolved === 'dark' ? 'light' : 'dark')) return;
  const style = document.createElement('style');
  style.appendChild(document.createTextNode('*,*::before,*::after{transition:none!important}'));
  document.head.appendChild(style);
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  void window.getComputedStyle(document.body).opacity; // apply the change before transitions come back
  setTimeout(() => style.remove(), 1);
}

interface ThemeContextValue {
  /** what the user chose */
  theme: Theme;
  /** what is shown right now */
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
}

const ThemeContext = React.createContext<ThemeContextValue>({ theme: 'system', resolvedTheme: 'light', setTheme: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = React.useSyncExternalStore<Theme>(subscribeTheme, readTheme, () => 'system');
  const systemDark = React.useSyncExternalStore(subscribeSystem, () => window.matchMedia(DARK_QUERY).matches, () => false);
  const resolvedTheme: 'light' | 'dark' = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  // Before the first paint: only in the HTML that the server sends, once.
  const inserted = React.useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
  });

  // After that React keeps the class in step (also after the remount React does in development).
  React.useLayoutEffect(() => {
    apply(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = React.useCallback((next: Theme) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the theme still changes for this visit */
    }
    apply(next === 'system' ? (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light') : next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const value = React.useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return React.useContext(ThemeContext);
}
