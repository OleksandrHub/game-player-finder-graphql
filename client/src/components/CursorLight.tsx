import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';

type Point = { x: number; y: number; t: number };

const LIFE = 460;
const MIN_STEP = 2;
const MAX_POINTS = 70;
const INTERACTIVE =
  'a, button, select, input, textarea, label, summary, [role="radio"], .card-interactive';

function hexToRgb(value: string): [number, number, number] {
  const hex = value.replace('#', '');
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((part) => part + part)
          .join('')
      : hex;
  const number = Number.parseInt(full, 16);
  return Number.isNaN(number)
    ? [34, 211, 238]
    : [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

export function CursorLight() {
  const { cursorGlow } = useTheme();
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const enabled = cursorGlow && !reduced;

  useEffect(() => {
    const canvas = ref.current;
    if (!enabled || !canvas || !window.matchMedia('(pointer: fine)').matches) {
      return;
    }
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }
    const points: Point[] = [];
    let rgb: [number, number, number] = [34, 211, 238];
    let additive = true;
    let boost = 1;
    let frame = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const readColor = () => {
      const root = document.documentElement;
      additive = root.dataset['theme'] !== 'light';
      const styles = getComputedStyle(root);
      rgb = hexToRgb(styles.getPropertyValue(additive ? '--glow' : '--accent-a').trim());
    };

    const stroke = (from: Point, to: Point, width: number, alpha: number) => {
      context.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
    };

    const draw = (now: number) => {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      while (points.length > 0 && now - points[0]!.t > LIFE) {
        points.shift();
      }
      if (points.length < 2) {
        frame = 0;
        return;
      }
      context.globalCompositeOperation = additive ? 'lighter' : 'source-over';
      context.lineCap = 'round';
      for (let index = 1; index < points.length; index += 1) {
        const from = points[index - 1]!;
        const to = points[index]!;
        const life = 1 - (now - to.t) / LIFE;
        const fade = life * life;
        stroke(from, to, (1.5 + 7 * life) * boost, 0.07 * fade);
        stroke(from, to, (0.6 + 2.2 * life) * boost, 0.32 * fade);
      }
      frame = requestAnimationFrame(draw);
    };

    const move = (event: PointerEvent) => {
      if (points.length === 0) {
        readColor();
      }
      const last = points[points.length - 1];
      if (!last || Math.hypot(event.clientX - last.x, event.clientY - last.y) >= MIN_STEP) {
        points.push({ x: event.clientX, y: event.clientY, t: performance.now() });
        if (points.length > MAX_POINTS) {
          points.shift();
        }
      }
      const target = event.target;
      boost = target instanceof Element && target.closest(INTERACTIVE) ? 1.5 : 1;
      if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }
  return <canvas ref={ref} className="cursor-trail" aria-hidden="true" />;
}
