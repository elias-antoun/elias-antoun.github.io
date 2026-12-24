import { useSyncExternalStore } from 'react';
import type { Theme } from './theme';

const read = () => document.documentElement.getAttribute('data-theme') as Theme;

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

/** The theme on <html>, which the bootstrap script in Layout.astro sets first. */
export const useTheme = () => useSyncExternalStore<Theme>(subscribe, read, () => 'light');

export function setTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage unavailable (private mode); the choice applies to this page only.
  }
}

export const toggleTheme = () => setTheme(read() === 'dark' ? 'light' : 'dark');
