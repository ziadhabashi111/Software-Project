import { api } from '@/lib/api';
import type { CurrentUser } from '@/lib/types/common';
import type {
  LoginRequest,
  LoginResult,
  RegisterRequest,
} from '@/lib/types/auth';

/** ACC-01: register a new user. Does not log in; returns the created profile. */
export function register(body: RegisterRequest): Promise<CurrentUser> {
  return api<CurrentUser>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** ACC-04/05: log in. The backend sets the httpOnly cookies in its response. */
export function login(body: LoginRequest): Promise<LoginResult> {
  return api<LoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * ACC-02: use the link from the verification email. The link works once and
 * expires after 24 hours; an invalid, expired or used link is a 400 on `token`.
 */
export function verifyEmail(token: string): Promise<{ message: string }> {
  const query = new URLSearchParams({ token });
  return api<{ message: string }>(`/auth/verify-email?${query}`);
}

/** ACC-02: email a new verification link to the logged-in user. */
export function resendVerification(): Promise<{ message: string }> {
  return api<{ message: string }>('/auth/resend-verification', {
    method: 'POST',
  });
}

/**
 * ACC-07: ask for a password-reset link. The answer is always the same message
 * whether or not the email is registered, so it never reveals accounts.
 */
export function forgotPassword(email: string): Promise<{ message: string }> {
  return api<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/**
 * ACC-07: set a new password with the token from the reset email. The link is
 * single-use and expires after 30 minutes; a bad token is a 400 on `token`.
 */
export function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ message: string }> {
  return api<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}
