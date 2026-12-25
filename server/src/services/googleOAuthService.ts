import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { ThemePreference, WorkspaceRole } from '../generated/prisma/client.js';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { createGoogleOAuthClient, generatePkcePair } from '../config/google.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';

export interface OAuthStatePayload {
  state: string;
  nonce: string;
  codeVerifier: string;
  mode: 'login' | 'link';
  linkUserId?: string;
}

export function createGoogleAuthSession(mode: 'login' | 'link', linkUserId?: string) {
  if (!env.isGoogleOAuthConfigured) {
    throw new AppError(
      'Google OAuth is not configured on this server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
      503,
      'GOOGLE_OAUTH_NOT_CONFIGURED'
    );
  }

  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(24).toString('hex');
  const { codeVerifier, codeChallenge } = generatePkcePair();

  const client = createGoogleOAuthClient();
  const authorizationUrl = client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
    prompt: 'select_account',
  });

  const signedStateToken = jwt.sign(
    {
      state,
      nonce,
      codeVerifier,
      mode,
      linkUserId,
    } satisfies OAuthStatePayload,
    env.jwtSecret,
    { expiresIn: '10m' }
  );

  return { authorizationUrl, signedStateToken };
}

export function verifySignedOAuthState(signedStateToken: string): OAuthStatePayload {
  try {
    return jwt.verify(signedStateToken, env.jwtSecret) as OAuthStatePayload;
  } catch {
    throw new AppError('OAuth session expired or invalid. Please try again.', 400, 'INVALID_OAUTH_STATE');
  }
}

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
}

export async function exchangeAndVerifyGoogleCode(
  code: string,
  codeVerifier: string,
  expectedNonce: string,
  oauthClient?: OAuth2Client
): Promise<VerifiedGoogleIdentity> {
  const client = oauthClient ?? createGoogleOAuthClient();

  const { tokens } = await client.getToken({
    code,
    codeVerifier,
  });

  if (!tokens.id_token) {
    throw new AppError('Google did not return an ID token', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.googleClientId,
  });

  const payload = ticket.getPayload();
  if (!payload) {
    throw new AppError('Invalid Google ID token payload', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const validIssuers = new Set(['https://accounts.google.com', 'accounts.google.com']);
  if (!payload.iss || !validIssuers.has(payload.iss)) {
    throw new AppError('Invalid Google token issuer', 401, 'INVALID_GOOGLE_TOKEN');
  }

  if (payload.aud !== env.googleClientId) {
    throw new AppError('Invalid Google token audience', 401, 'INVALID_GOOGLE_TOKEN');
  }

  if (!payload.nonce || payload.nonce !== expectedNonce) {
    throw new AppError('Google token nonce mismatch', 401, 'INVALID_GOOGLE_TOKEN');
  }

  if (!payload.sub || !payload.email || !payload.email_verified) {
    throw new AppError(
      'Google account must have a verified email address',
      403,
      'GOOGLE_EMAIL_UNVERIFIED'
    );
  }

  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: Boolean(payload.email_verified),
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture,
  };
}

export async function handleGoogleSignInOrSignUp(identity: VerifiedGoogleIdentity) {
  const existingIdentity = await prisma.accountIdentity.findUnique({
    where: {
      provider_providerAccountId: {
        provider: 'google',
        providerAccountId: identity.sub,
      },
    },
    include: {
      user: true,
    },
  });

  if (existingIdentity) {
    const token = signToken({
      userId: existingIdentity.user.id,
      email: existingIdentity.user.email,
    });
    return {
      user: existingIdentity.user,
      token,
      isNewUser: false,
    };
  }

  const existingEmailUser = await prisma.user.findUnique({
    where: { email: identity.email },
  });

  if (existingEmailUser) {
    throw new AppError(
      'An account with this email already exists. Please sign in with your password and link Google in Account Settings.',
      409,
      'EMAIL_EXISTS_LINK_REQUIRED'
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: identity.name,
        email: identity.email,
        passwordHash: null,
        profileImageUrl: identity.picture ?? null,
        onboardingCompleted: false,
      },
    });

    await tx.accountIdentity.create({
      data: {
        userId: user.id,
        provider: 'google',
        providerAccountId: identity.sub,
      },
    });

    await tx.userPreference.create({
      data: {
        userId: user.id,
        theme: ThemePreference.SYSTEM,
      },
    });

    await tx.workspace.create({
      data: {
        name: `${identity.name.split(' ')[0]}'s Workspace`,
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: WorkspaceRole.OWNER,
          },
        },
      },
    });

    return user;
  });

  const token = signToken({
    userId: created.id,
    email: created.email,
  });

  return {
    user: created,
    token,
    isNewUser: true,
  };
}

export async function linkGoogleIdentityToUser(userId: string, identity: VerifiedGoogleIdentity) {
  const existingIdentity = await prisma.accountIdentity.findUnique({
    where: {
      provider_providerAccountId: {
        provider: 'google',
        providerAccountId: identity.sub,
      },
    },
  });

  if (existingIdentity && existingIdentity.userId !== userId) {
    throw new AppError(
      'This Google account is already linked to another HookRelay account.',
      409,
      'IDENTITY_ALREADY_LINKED'
    );
  }

  if (existingIdentity && existingIdentity.userId === userId) {
    return existingIdentity;
  }

  return prisma.accountIdentity.create({
    data: {
      userId,
      provider: 'google',
      providerAccountId: identity.sub,
    },
  });
}

export async function unlinkGoogleIdentity(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { identities: true },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  const googleIdentity = user.identities.find((id) => id.provider === 'google');
  if (!googleIdentity) {
    throw new AppError('Google account is not linked', 404, 'NOT_FOUND');
  }

  const otherIdentitiesCount = user.identities.filter((id) => id.provider !== 'google').length;
  if (!user.passwordHash && otherIdentitiesCount === 0) {
    throw new AppError(
      'Cannot unlink Google because it is your only sign-in method. Set a password first.',
      400,
      'ONLY_SIGNIN_METHOD'
    );
  }

  await prisma.accountIdentity.delete({ where: { id: googleIdentity.id } });
}
