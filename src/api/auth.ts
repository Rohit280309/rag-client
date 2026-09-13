import { api } from './api';
import type { ApiResponse, AuthData, LoginPayload, SignupPayload, User } from '../types/auth';

export { ApiError } from './api';

export async function loginApi(payload: LoginPayload): Promise<ApiResponse<AuthData>> {
  return api.post<ApiResponse<AuthData>>('/auth/login', payload);
}

export async function signupApi(payload: SignupPayload): Promise<ApiResponse<AuthData>> {
  return api.post<ApiResponse<AuthData>>('/auth/signup', payload);
}

export async function refreshTokenApi(refreshToken: string): Promise<ApiResponse<AuthData>> {
  return api.post<ApiResponse<AuthData>>('/auth/refresh', { refreshToken });
}

export async function getMeApi(token?: string): Promise<ApiResponse<User>> {
  return api.get<ApiResponse<User>>('/auth/me', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}
