import { create } from 'zustand';
import { AuthSession, AuthUser } from '../auth/authTypes';
import { isTokenExpired } from '../auth/authUtils';
import { setAccessTokenGetter, setUnauthorizedHandler } from '../services/apiClient';
import { tokenStorage } from '../services/tokenStorage';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  status: AuthStatus;
  isLoading: boolean;
  error: string | null;
  restoreSession: () => Promise<void>;
  setSession: (session: AuthSession) => Promise<void>;
  logout: () => Promise<void>;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  status: 'loading',
  isLoading: false,
  error: null,

  restoreSession: async () => {
    set({ status: 'loading' });
    const session = await tokenStorage.getSession();

    if (!session?.accessToken || isTokenExpired(session.accessToken)) {
      await tokenStorage.clearSession();
      set({ user: null, accessToken: null, status: 'unauthenticated' });
      return;
    }

    set({
      user: session.user,
      accessToken: session.accessToken,
      status: 'authenticated',
    });
  },

  setSession: async (session) => {
    await tokenStorage.setSession(session);
    set({
      user: session.user,
      accessToken: session.accessToken,
      status: 'authenticated',
      isLoading: false,
      error: null,
    });
  },

  logout: async () => {
    await tokenStorage.clearSession();
    set({
      user: null,
      accessToken: null,
      status: 'unauthenticated',
      isLoading: false,
    });
  },

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));

setAccessTokenGetter(() => useAuthStore.getState().accessToken);
setUnauthorizedHandler(() => {
  const { status, logout } = useAuthStore.getState();
  if (status === 'authenticated') {
    void logout();
  }
});
