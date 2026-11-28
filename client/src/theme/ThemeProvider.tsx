import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'dark' | 'light';
export type Accent = 'cyan' | 'violet' | 'emerald' | 'amber';
export type Quality = 'auto' | 'high' | 'low';

type ThemeContextValue = {
  mode: ThemeMode;
  resolved: 'dark' | 'light';
  accent: Accent;
  quality: Quality;
  fx: 'high' | 'low';
  cursorGlow: boolean;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: Accent) => void;
  setQuality: (quality: Quality) => void;
  setCursorGlow: (value: boolean) => void;
};

const MODE_KEY = 'gpf.theme';
const ACCENT_KEY = 'gpf.accent';
const QUALITY_KEY = 'gpf.fx';
const CURSOR_KEY = 'gpf.cursor';
const modes: ThemeMode[] = ['system', 'dark', 'light'];
const accents: Accent[] = ['cyan', 'violet', 'emerald', 'amber'];
const qualities: Quality[] = ['auto', 'high', 'low'];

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

function autoFx(): 'high' | 'low' {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const weak =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2) ||
    (memory !== undefined && memory <= 2);
  return weak ? 'low' : 'high';
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => readStored(MODE_KEY, modes, 'system'));
  const [accent, setAccent] = useState<Accent>(() => readStored(ACCENT_KEY, accents, 'cyan'));
  const [quality, setQuality] = useState<Quality>(() => readStored(QUALITY_KEY, qualities, 'auto'));
  const [cursorGlow, setCursorGlow] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CURSOR_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const [system, setSystem] = useState<'dark' | 'light'>(systemTheme);

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => setSystem(query.matches ? 'light' : 'dark');
    query.addEventListener('change', handler);
    return () => query.removeEventListener('change', handler);
  }, []);

  const resolved = mode === 'system' ? system : mode;
  const fx = useMemo(() => (quality === 'auto' ? autoFx() : quality), [quality]);

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.accent = accent;
    document.documentElement.dataset.fx = fx;
    try {
      localStorage.setItem(MODE_KEY, mode);
      localStorage.setItem(ACCENT_KEY, accent);
      localStorage.setItem(QUALITY_KEY, quality);
      localStorage.setItem(CURSOR_KEY, cursorGlow ? 'on' : 'off');
    } catch {
      return;
    }
  }, [resolved, accent, mode, fx, quality, cursorGlow]);

  const value = useMemo(
    () => ({
      mode,
      resolved,
      accent,
      quality,
      fx,
      cursorGlow,
      setMode,
      setAccent,
      setQuality,
      setCursorGlow,
    }),
    [mode, resolved, accent, quality, fx, cursorGlow],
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
