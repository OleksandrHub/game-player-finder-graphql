import { useApolloClient } from '@apollo/client/react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ToastProvider';
import { LoginDocument, LogoutAllDocument, LogoutDocument, RegisterDocument } from '@/api/auth';
import { refreshSession, type AuthPayload, type SessionUser } from '@/auth/refresh';
import { onSessionExpired, refreshStore } from '@/auth/session';
import { tokenStore } from '@/auth/tokenStore';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export type RegisterInput = {
  nickname: string;
  email: string;
  password: string;
  city?: string;
  languages?: string[];
};

type AuthContextValue = {
  status: AuthStatus;
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  logoutEverywhere: () => Promise<void>;
  updateUser: (patch: Partial<Omit<SessionUser, 'id'>>) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useApolloClient();
  const { t } = useTranslation();
  const toast = useToast();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);

  const accept = useCallback((payload: AuthPayload) => {
    tokenStore.set(payload.accessToken);
    refreshStore.set(payload.refreshToken);
    setUser(payload.user);
    setStatus('authenticated');
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!refreshStore.get()) {
      setStatus('anonymous');
      return;
    }
    void refreshSession().then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setUser(result.payload.user);
        setStatus('authenticated');
      } else {
        setStatus('anonymous');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () =>
      onSessionExpired(() => {
        setUser(null);
        setStatus('anonymous');
        void client.clearStore();
        toast.info(t('errors.sessionExpired'));
      }),
    [client, toast, t],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await client.mutate({
        mutation: LoginDocument,
        variables: { email, password },
      });
      if (!data) {
        throw new Error('Empty login response');
      }
      await client.clearStore();
      accept(data.login);
    },
    [client, accept],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { data } = await client.mutate({ mutation: RegisterDocument, variables: { input } });
      if (!data) {
        throw new Error('Empty register response');
      }
      await client.clearStore();
      accept(data.register);
    },
    [client, accept],
  );

  const logout = useCallback(async () => {
    const refreshToken = refreshStore.get();
    if (refreshToken) {
      try {
        await client.mutate({ mutation: LogoutDocument, variables: { refreshToken } });
      } catch {
        refreshStore.clear();
      }
    }
    tokenStore.set(null);
    refreshStore.clear();
    setUser(null);
    setStatus('anonymous');
    await client.clearStore();
  }, [client]);

  const logoutEverywhere = useCallback(async () => {
    await client.mutate({ mutation: LogoutAllDocument });
    tokenStore.set(null);
    refreshStore.clear();
    setUser(null);
    setStatus('anonymous');
    await client.clearStore();
  }, [client]);

  const updateUser = useCallback((patch: Partial<Omit<SessionUser, 'id'>>) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const value = useMemo(
    () => ({ status, user, login, register, logout, logoutEverywhere, updateUser }),
    [status, user, login, register, logout, logoutEverywhere, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
