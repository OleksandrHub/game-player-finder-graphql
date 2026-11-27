import { GRAPHQL_URL } from '@/api/config';
import { notifySessionExpired, refreshStore } from '@/auth/session';
import { tokenStore } from '@/auth/tokenStore';

export type SessionUser = {
  id: string;
  nickname: string;
  email: string | null;
  city: string | null;
  languages: string[];
};

export type AuthPayload = {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
};

export type RefreshResult =
  { ok: true; payload: AuthPayload } | { ok: false; reason: 'rejected' | 'network' };

const REFRESH_MUTATION = `
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      accessToken
      refreshToken
      user { id nickname email city languages }
    }
  }
`;

async function requestRefresh(token: string): Promise<AuthPayload | null> {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: REFRESH_MUTATION, variables: { refreshToken: token } }),
  });
  const body = (await response.json()) as { data?: { refreshToken?: AuthPayload } | null };
  return body.data?.refreshToken ?? null;
}

function accept(payload: AuthPayload): RefreshResult {
  tokenStore.set(payload.accessToken);
  refreshStore.set(payload.refreshToken);
  return { ok: true, payload };
}

async function performRefresh(): Promise<RefreshResult> {
  const stored = refreshStore.get();
  if (!stored) {
    return { ok: false, reason: 'rejected' };
  }
  try {
    const payload = await requestRefresh(stored);
    if (payload) {
      return accept(payload);
    }
    const rotated = refreshStore.get();
    if (rotated && rotated !== stored) {
      const retried = await requestRefresh(rotated);
      if (retried) {
        return accept(retried);
      }
    }
    notifySessionExpired();
    return { ok: false, reason: 'rejected' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

let inflight: Promise<RefreshResult> | null = null;

export function refreshSession(): Promise<RefreshResult> {
  inflight ??= performRefresh().finally(() => {
    inflight = null;
  });
  return inflight;
}
