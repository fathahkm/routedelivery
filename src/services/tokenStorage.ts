import { AuthSession } from '../auth/authTypes';
import { secureStore } from './secureStore';

const ACCESS_TOKEN_KEY = 'auth.accessToken';
const USER_KEY = 'auth.user';

const parseJson = <T>(value: string | null): T | null => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

export const tokenStorage = {
  async getSession(): Promise<AuthSession | null> {
    const [accessToken, userJson] = await Promise.all([
      secureStore.getItem(ACCESS_TOKEN_KEY),
      secureStore.getItem(USER_KEY),
    ]);

    if (!accessToken || !userJson) {
      return null;
    }

    const user = parseJson<AuthSession['user']>(userJson);
    if (!user) {
      return null;
    }

    return { accessToken, user };
  },

  async setSession(session: AuthSession) {
    await Promise.all([
      secureStore.setItem(ACCESS_TOKEN_KEY, session.accessToken),
      secureStore.setItem(USER_KEY, JSON.stringify(session.user)),
    ]);
  },

  async clearSession() {
    await Promise.all([
      secureStore.deleteItem(ACCESS_TOKEN_KEY),
      secureStore.deleteItem(USER_KEY),
    ]);
  },
};
