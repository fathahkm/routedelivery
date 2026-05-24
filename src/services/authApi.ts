import { AuthSession } from '../auth/authTypes';
import { apiClient } from './apiClient';

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
};

export type LoginPayload = {
  identifier: string;
  password: string;
};

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    const response = await apiClient.post<ApiResponse<AuthSession>>(
      '/auth/login',
      payload
    );
    return response.data.data;
  },
};
