import React, { useState, useEffect } from 'react';
import type { User, LoginPayload, SignupPayload } from '../types/auth';
import { loginApi, signupApi, getMeApi, refreshTokenApi } from '../api/auth';
import { TOKEN_STORAGE_KEY, REFRESH_TOKEN_STORAGE_KEY } from '../api/api';
import { AuthContext } from './AuthContextDefinition';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function initAuth() {
      const storedAccessToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

      if (!storedAccessToken && !storedRefreshToken) {
        setIsLoading(false);
        return;
      }

      // Try validating existing access token first
      if (storedAccessToken) {
        try {
          const response = await getMeApi(storedAccessToken);
          if (response.success && response.data) {
            setUser(response.data);
            setToken(storedAccessToken);
            setIsLoading(false);
            return;
          }
        } catch {
          // Access token might be expired, fallback to refresh token below
        }
      }

      // If access token failed/missing, try renewing via refresh token
      if (storedRefreshToken) {
        try {
          const refreshRes = await refreshTokenApi(storedRefreshToken);
          if (refreshRes.success && refreshRes.data) {
            localStorage.setItem(TOKEN_STORAGE_KEY, refreshRes.data.accessToken);
            localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshRes.data.refreshToken);
            setToken(refreshRes.data.accessToken);
            setUser(refreshRes.data.user);
            setIsLoading(false);
            return;
          }
        } catch {
          // Refresh token expired or revoked
        }
      }

      // Clear expired credentials
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      setToken(null);
      setUser(null);
      setIsLoading(false);
    }

    initAuth();
  }, []);

  const login = async (payload: LoginPayload) => {
    const res = await loginApi(payload);
    if (res.data) {
      localStorage.setItem(TOKEN_STORAGE_KEY, res.data.accessToken);
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, res.data.refreshToken);
      setToken(res.data.accessToken);
      setUser(res.data.user);
    }
  };

  const signup = async (payload: SignupPayload) => {
    const res = await signupApi(payload);
    if (res.data) {
      localStorage.setItem(TOKEN_STORAGE_KEY, res.data.accessToken);
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, res.data.refreshToken);
      setToken(res.data.accessToken);
      setUser(res.data.user);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
