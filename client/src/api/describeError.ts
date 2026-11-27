import type { TFunction } from 'i18next';
import { parseApiError } from '@/api/errors';

export function describeError(t: TFunction, error: unknown): string {
  const parsed = parseApiError(error);
  switch (parsed.code) {
    case 'NETWORK':
      return t('errors.network');
    case 'UNAUTHENTICATED':
      return t('errors.sessionExpired');
    case 'FORBIDDEN':
      return t('errors.forbidden');
    case 'NOT_FOUND':
      return t('errors.notFound');
    case 'BAD_USER_INPUT':
      return parsed.message || t('errors.generic');
    default:
      return t('errors.generic');
  }
}
