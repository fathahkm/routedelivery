import axios from 'axios';
import Constants from 'expo-constants';

type AccessTokenGetter = () => string | null;

type UnauthorizedHandler = () => void;

const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL ||
  Constants.expoConfig?.extra?.apiUrl ||
  'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
});

let accessTokenGetter: AccessTokenGetter | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export const setAccessTokenGetter = (getter: AccessTokenGetter) => {
  accessTokenGetter = getter;
};

export const setUnauthorizedHandler = (handler: UnauthorizedHandler) => {
  unauthorizedHandler = handler;
};

apiClient.interceptors.request.use((config) => {
  const token = accessTokenGetter?.();
  if (token) {
    if (config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      config.headers = { Authorization: `Bearer ${token}` } as any;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);
