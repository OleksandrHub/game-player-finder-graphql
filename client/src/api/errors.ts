import { CombinedGraphQLErrors } from '@apollo/client';

export type ApiError = {
  code: 'UNAUTHENTICATED' | 'BAD_USER_INPUT' | 'FORBIDDEN' | 'NOT_FOUND' | 'NETWORK' | 'UNKNOWN';
  message: string;
  field?: string;
};

const known = new Set(['UNAUTHENTICATED', 'BAD_USER_INPUT', 'FORBIDDEN', 'NOT_FOUND']);

export function parseApiError(error: unknown): ApiError {
  if (CombinedGraphQLErrors.is(error)) {
    const first = error.errors[0];
    const code = first?.extensions?.['code'];
    const field = first?.extensions?.['field'];
    return {
      code: typeof code === 'string' && known.has(code) ? (code as ApiError['code']) : 'UNKNOWN',
      message: first?.message ?? '',
      field: typeof field === 'string' ? field : undefined,
    };
  }
  return { code: 'NETWORK', message: error instanceof Error ? error.message : '' };
}

export function isUnauthenticated(error: unknown): boolean {
  return CombinedGraphQLErrors.is(error)
    ? error.errors.some((item) => item.extensions?.['code'] === 'UNAUTHENTICATED')
    : false;
}
