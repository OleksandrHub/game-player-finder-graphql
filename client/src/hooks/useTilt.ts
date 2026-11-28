import { useMemo, type PointerEvent } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';

const PROPERTIES = ['--rx', '--ry', '--mx', '--my'];

export function useTilt(maxDegrees = 6) {
  const { fx } = useTheme();
  const reduced = usePrefersReducedMotion();
  const enabled = fx === 'high' && !reduced && window.matchMedia('(pointer: fine)').matches;

  return useMemo(() => {
    if (!enabled) {
      return {};
    }
    return {
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const element = event.currentTarget;
        const rect = element.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        element.style.setProperty('--rx', `${((0.5 - y) * maxDegrees * 2).toFixed(2)}deg`);
        element.style.setProperty('--ry', `${((x - 0.5) * maxDegrees * 2).toFixed(2)}deg`);
        element.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        element.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        element.dataset['tilt'] = 'on';
      },
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        const element = event.currentTarget;
        PROPERTIES.forEach((property) => element.style.removeProperty(property));
        element.dataset['tilt'] = 'off';
      },
    };
  }, [enabled, maxDegrees]);
}
