import { ApiError, apiRequest } from './apiClient';
import type { AdminUser } from '../types/store';

interface AuthUserResponse {
  user: AdminUser;
}

export async function login(
  email: string,
  password: string
): Promise<AdminUser> {
  const data = await apiRequest<AuthUserResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipUnauthorizedHandler: true,
  });
  return data.user;
}

export async function logout(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/auth/logout', {
    method: 'POST',
    skipUnauthorizedHandler: true,
  });
}

export async function getSession(): Promise<AdminUser | null> {
  const data = await apiRequest<{ authenticated: boolean; user: AdminUser | null }>(
    '/auth/session',
    { skipUnauthorizedHandler: true }
  );
  return data.authenticated ? data.user : null;
}

export async function getMe(): Promise<AdminUser | null> {
  try {
    const data = await apiRequest<AuthUserResponse>('/auth/me', {
      skipUnauthorizedHandler: true,
    });
    return data.user;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}
