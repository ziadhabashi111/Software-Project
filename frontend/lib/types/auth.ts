import type { CurrentUser } from './common';

/** `POST /auth/register` body (ACC-01). */
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  /** Terms and privacy consent; must be true. */
  consent: boolean;
}

/** `POST /auth/login` body (ACC-04). */
export interface LoginRequest {
  email: string;
  password: string;
}

/** `POST /auth/login` response. Tokens are set as httpOnly cookies, not returned. */
export interface LoginResult {
  user: CurrentUser;
  mustChangePassword: boolean;
}
