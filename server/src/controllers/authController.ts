import { Request, Response } from 'express';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import {
  clearAuthCookies,
  OAUTH_STATE_COOKIE_NAME,
  setAuthCookies,
} from '../utils/cookies.js';
import * as authService from '../services/authService.js';
import * as googleOAuthService from '../services/googleOAuthService.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.registerUser(req.body);
  setAuthCookies(res, data.token);
  res.status(201).json({ success: true, data });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.loginUser(req.body);
  setAuthCookies(res, data.token);
  res.status(200).json({ success: true, data });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getUserProfile(req.user!.id);
  res.status(200).json({ success: true, data: user });
});

export const updatePassword = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.updateUserPassword(req.user!.id, req.body);
  res.status(200).json({ success: true, data: user });
});

export const googleConfigStatus = asyncHandler(async (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: { configured: env.isGoogleOAuthConfigured },
  });
});

export const googleAuthStart = asyncHandler(async (req: Request, res: Response) => {
  if (!env.isGoogleOAuthConfigured) {
    if (req.accepts('html')) {
      return res.redirect(`${env.frontendUrl}/login?error=google_not_configured`);
    }
    throw new AppError(
      'Google OAuth is not configured on this server.',
      503,
      'GOOGLE_OAUTH_NOT_CONFIGURED'
    );
  }

  const { authorizationUrl, signedStateToken } = googleOAuthService.createGoogleAuthSession('login');
  res.cookie(OAUTH_STATE_COOKIE_NAME, signedStateToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 10 * 60 * 1000,
  });

  res.redirect(authorizationUrl);
});

export const googleLinkStart = asyncHandler(async (req: Request, res: Response) => {
  if (!env.isGoogleOAuthConfigured) {
    throw new AppError(
      'Google OAuth is not configured on this server.',
      503,
      'GOOGLE_OAUTH_NOT_CONFIGURED'
    );
  }

  const { authorizationUrl, signedStateToken } = googleOAuthService.createGoogleAuthSession(
    'link',
    req.user!.id
  );
  res.cookie(OAUTH_STATE_COOKIE_NAME, signedStateToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 10 * 60 * 1000,
  });

  res.status(200).json({ success: true, data: { authorizationUrl } });
});

export const googleAuthCallback = asyncHandler(async (req: Request, res: Response) => {
  const { code, state, error } = req.query as Record<string, string | undefined>;
  const stateCookie = req.cookies?.[OAUTH_STATE_COOKIE_NAME] as string | undefined;
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: '/' });

  if (error) {
    return res.redirect(`${env.frontendUrl}/login?error=google_canceled`);
  }

  if (!code || !state || !stateCookie) {
    return res.redirect(`${env.frontendUrl}/login?error=invalid_oauth_state`);
  }

  let parsedState: googleOAuthService.OAuthStatePayload;
  try {
    parsedState = googleOAuthService.verifySignedOAuthState(stateCookie);
  } catch {
    return res.redirect(`${env.frontendUrl}/login?error=expired_oauth_state`);
  }

  if (parsedState.state !== state) {
    return res.redirect(`${env.frontendUrl}/login?error=invalid_oauth_state`);
  }

  try {
    const identity = await googleOAuthService.exchangeAndVerifyGoogleCode(
      code,
      parsedState.codeVerifier,
      parsedState.nonce
    );

    if (parsedState.mode === 'link' && parsedState.linkUserId) {
      await googleOAuthService.linkGoogleIdentityToUser(parsedState.linkUserId, identity);
      return res.redirect(`${env.frontendUrl}/settings?google=linked`);
    }

    const result = await googleOAuthService.handleGoogleSignInOrSignUp(identity);
    setAuthCookies(res, result.token);

    if (result.isNewUser && !result.user.onboardingCompleted) {
      return res.redirect(`${env.frontendUrl}/onboarding`);
    }

    return res.redirect(`${env.frontendUrl}/dashboard`);
  } catch (err) {
    if (err instanceof AppError && err.code === 'EMAIL_EXISTS_LINK_REQUIRED') {
      return res.redirect(`${env.frontendUrl}/login?error=email_exists_link_required`);
    }
    if (err instanceof AppError && err.code === 'IDENTITY_ALREADY_LINKED') {
      return res.redirect(`${env.frontendUrl}/settings?error=google_already_linked`);
    }
    return res.redirect(`${env.frontendUrl}/login?error=google_auth_failed`);
  }
});

export const unlinkGoogle = asyncHandler(async (req: Request, res: Response) => {
  await googleOAuthService.unlinkGoogleIdentity(req.user!.id);
  res.status(200).json({ success: true, message: 'Google account disconnected' });
});
