import { useMemo } from 'react';
import { useTheme } from '@/theme/ThemeProvider';

export type SceneColors = { primary: string; secondary: string; dark: boolean };

export function useSceneColors(): SceneColors {
  const { accent, resolved } = useTheme();
  return useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    const glow = styles.getPropertyValue('--glow').trim() || '#22d3ee';
    const accentA = styles.getPropertyValue('--accent-a').trim() || '#2563eb';
    const accentB = styles.getPropertyValue('--accent-b').trim() || '#0891b2';
    return resolved === 'dark'
      ? { primary: glow, secondary: accentA, dark: true }
      : { primary: accentA, secondary: accentB, dark: false };
  }, [accent, resolved]);
}
