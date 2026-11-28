import { useLayoutEffect, useState, type RefObject } from 'react';

const NEEDED_SPACE = 360;

export function useDropUp(anchor: RefObject<HTMLElement | null>, open: boolean): boolean {
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    if (!open || !anchor.current) {
      return;
    }
    const rect = anchor.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setUp(below < NEEDED_SPACE && rect.top > below);
  }, [open, anchor]);
  return up;
}
