export type ThemeMode = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'polco_ui_theme_v1';
export const DEFAULT_THEME: ThemeMode = 'dark';

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadSavedTheme(storage?: StorageLike): ThemeMode {
  try {
    const store =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return DEFAULT_THEME;
    const raw = store.getItem(THEME_STORAGE_KEY);
    return raw === 'light' ? 'light' : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function persistTheme(theme: ThemeMode, storage?: StorageLike): void {
  try {
    const store =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors cleanly
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.style.colorScheme = theme;
}
