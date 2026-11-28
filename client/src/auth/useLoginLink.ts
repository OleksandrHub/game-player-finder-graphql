import { useLocation } from 'react-router';
import { routes } from '@/app/routes';

export function useLoginLink(mode: 'login' | 'register' = 'login') {
  const location = useLocation();
  return {
    to: mode === 'register' ? `${routes.login}?mode=register` : routes.login,
    state: { from: `${location.pathname}${location.search}` },
  };
}
