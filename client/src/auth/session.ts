import { tokenStore } from '@/auth/tokenStore';

const REFRESH_KEY = 'gpf.refresh';

export const refreshStore = {
  get: (): string | null => {
    try {
      return localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string): void => {
    try {
      localStorage.setItem(REFRESH_KEY, token);
    } catch {
      return;
    }
  },
  clear: (): void => {
    try {
      localStorage.removeItem(REFRESH_KEY);
    } catch {
      return;
    }
  },
};

const expiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

export function notifySessionExpired(): void {
  tokenStore.set(null);
  refreshStore.clear();
  expiredListeners.forEach((listener) => listener());
}
