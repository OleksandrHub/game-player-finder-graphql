import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'dark' | 'light';
export type Accent = 'cyan' | 'violet' | 'emerald' | 'amber';

type ThemeContextValue = {
  mode: ThemeMode;
  resolved: 'dark' | 'light';
  accent: Accent;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: Accent) => void;
};

const MODE_KEY = 'gpf.theme';
const ACCENT_KEY = 'gpf.accent';
const modes: ThemeMode[] = ['system', 'dark', 'light'];
const accents: Accent[] = ['cyan', 'violet', 'emerald', 'amber'];

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

function systemTheme(): 'dark' | 'light' {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => readStored(MODE_KEY, modes, 'system'));
  const [accent, setAccent] = useState<Accent>(() => readStored(ACCENT_KEY, accents, 'cyan'));
  const [system, setSystem] = useState<'dark' | 'light'>(systemTheme);

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => setSystem(query.matches ? 'light' : 'dark');
    query.addEventListener('change', handler);
    return () => query.removeEventListener('change', handler);
  }, []);

  const resolved = mode === 'system' ? system : mode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.accent = accent;
    try {
      localStorage.setItem(MODE_KEY, mode);
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      return;
    }
  }, [resolved, accent, mode]);

  const value = useMemo(
    () => ({ mode, resolved, accent, setMode, setAccent }),
    [mode, resolved, accent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}

export const accentOptions: ReadonlyArray<{ value: Accent; from: string; to: string }> = [
  { value: 'cyan', from: '#2563eb', to: '#22d3ee' },
  { value: 'violet', from: '#7c3aed', to: '#a78bfa' },
  { value: 'emerald', from: '#059669', to: '#34d399' },
  { value: 'amber', from: '#ea580c', to: '#fbbf24' },
];
