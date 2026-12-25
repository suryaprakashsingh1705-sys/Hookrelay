import crypto from 'crypto';
import { Response } from 'express';
import { env } from '../config/env.js';

export const SESSION_COOKIE_NAME = 'hookrelay_session';
export const CSRF_COOKIE_NAME = 'hookrelay_csrf';
export const OAUTH_STATE_COOKIE_NAME = 'hookrelay_oauth_state';

const isProd = env.nodeEnv === 'production';

export function setAuthCookies(res: Response, token: string): string {
  const csrfToken = crypto.randomBytes(24).toString('hex');

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
}
