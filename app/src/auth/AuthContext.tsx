import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { authApi, type Session, type User } from '../api/auth';
import { ApiError } from '../api/client';
import { storage } from '../storage';

const KEY = 'samaritan.session';
type Status = 'loading' | 'signedOut' | 'signedIn';

type Ctx = {
  status: Status;
  user: User | null;
  getAccessToken: () => string | null;
  signIn: (phone: string, password: string) => Promise<void>;
  signInWithSocial: (
    provider: 'google' | 'facebook',
    token: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx>(null as unknown as Ctx);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const session = useRef<Session | null>(null);

  async function apply(nextSession: Session) {
    session.current = nextSession;
    await storage.set(
      KEY,
      JSON.stringify({ refreshToken: nextSession.refreshToken }),
    );
    setUser(nextSession.user);
    setStatus('signedIn');
  }

  useEffect(() => {
    void (async () => {
      try {
        const raw = await storage.get(KEY);
        if (!raw) {
          setStatus('signedOut');
          return;
        }
        const stored = JSON.parse(raw) as { refreshToken: string };
        await apply(await authApi.refresh(stored.refreshToken));
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await storage.remove(KEY);
        }
        setStatus('signedOut');
      }
    })();
  }, []);

  const value: Ctx = {
    status,
    user,
    getAccessToken: () => session.current?.accessToken ?? null,
    signIn: async (phone, password) => {
      await apply(await authApi.login(phone, password));
    },
    signInWithSocial: async (provider, token) =>
      apply(
        provider === 'google'
          ? await authApi.google(token)
          : await authApi.facebook(token),
      ),
    signOut: async () => {
      const refreshToken = session.current?.refreshToken;
      session.current = null;
      await storage.remove(KEY);
      setUser(null);
      setStatus('signedOut');
      if (refreshToken) {
        void authApi.logout(refreshToken).catch(() => {});
      }
    },
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
