import type { ApiResponse, AuthData } from '../types/auth';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const TOKEN_STORAGE_KEY = 'rag_access_token';
export const REFRESH_TOKEN_STORAGE_KEY = 'rag_refresh_token';

export class ApiError extends Error {
  errors?: Record<string, string>;
  statusCode?: number;

  constructor(message: string, statusCode?: number, errors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

/**
 * Middleware: Apply default headers, Content-Type, and Bearer token
 */
function applyRequestMiddleware(options: RequestInit = {}): Headers {
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // If Authorization is not explicitly set, inject from localStorage if available
  if (!headers.has('Authorization')) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return headers;
}

/**
 * Middleware: Parse response, extract ApiResponse format or handle errors
 */
async function applyResponseMiddleware<T>(response: Response): Promise<T> {
  let data: (ApiResponse<T> & { message?: string; errors?: Record<string, string> }) | null;
  try {
    data = (await response.json()) as ApiResponse<T> & { message?: string; errors?: Record<string, string> };
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data?.errors);
  }

  return data as T;
}

// Track whether a refresh is in flight to avoid duplicate refreshes
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

async function tryRefreshToken(): Promise<string | null> {
  const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  if (!storedRefreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken: storedRefreshToken }),
    });

    if (!response.ok) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      return null;
    }

    const data = (await response.json()) as ApiResponse<AuthData>;
    if (data.success && data.data) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.data.accessToken);
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, data.data.refreshToken);
      return data.data.accessToken;
    }

    return null;
  } catch {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    return null;
  }
}

/**
 * Core HTTP client request handler with transparent token refresh
 */
export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = applyRequestMiddleware(options);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Unable to connect to server. Please check if the server is running on port 5000.');
  }

  // If 401 Unauthorized occurs on an authenticated route, attempt auto-refresh
  const isAuthRoute =
    endpoint.includes('/auth/login') ||
    endpoint.includes('/auth/signup') ||
    endpoint.includes('/auth/refresh');

  if (response.status === 401 && !isAuthRoute) {
    const currentRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

    if (currentRefreshToken) {
      if (!isRefreshing) {
        isRefreshing = true;
        const newAccessToken = await tryRefreshToken();
        isRefreshing = false;

        if (newAccessToken) {
          onRefreshed(newAccessToken);
          // Retry the current request
          const retryHeaders = new Headers(options.headers || {});
          retryHeaders.set('Content-Type', 'application/json');
          retryHeaders.set('Authorization', `Bearer ${newAccessToken}`);

          const retryResponse = await fetch(url, {
            ...options,
            headers: retryHeaders,
          });
          return applyResponseMiddleware<T>(retryResponse);
        }
      } else {
        // Queue the request until refresh completes
        return new Promise<T>((resolve, reject) => {
          refreshSubscribers.push(async (newToken: string) => {
            try {
              const retryHeaders = new Headers(options.headers || {});
              retryHeaders.set('Content-Type', 'application/json');
              retryHeaders.set('Authorization', `Bearer ${newToken}`);

              const retryResponse = await fetch(url, {
                ...options,
                headers: retryHeaders,
              });
              resolve(applyResponseMiddleware<T>(retryResponse));
            } catch (err) {
              reject(err);
            }
          });
        });
      }
    }
  }

  return applyResponseMiddleware<T>(response);
}

/**
 * HTTP Method shortcuts
 */
export const api = {
  get: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
};
