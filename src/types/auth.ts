export interface User {
  id: string | number;
  email: string;
  name?: string | null;
}

export interface AuthData {
  user: User;
  accessToken: string;
  refreshToken: string;
}


export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string>;
}


export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  email: string;
  password: string;
  name?: string;
}
