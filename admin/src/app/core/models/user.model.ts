export type UserRole = 'SUPER_ADMIN' | 'MANAGER' | 'OPERATOR';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  establishmentId: string | null;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: User;
}
