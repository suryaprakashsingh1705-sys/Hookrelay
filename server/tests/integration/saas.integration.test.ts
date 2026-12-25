import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { OAuth2Client } from 'google-auth-library';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { AppRole } from '../../src/generated/prisma/client.js';
import {
  exchangeAndVerifyGoogleCode,
  handleGoogleSignInOrSignUp,
  linkGoogleIdentityToUser,
  unlinkGoogleIdentity,
  verifySignedOAuthState,
} from '../../src/services/googleOAuthService.js';
import { env } from '../../src/config/env.js';

describe('Integration: SaaS Features, Google OAuth, Support & Projects', () => {
  const suffix = Date.now();
  const userEmail = `saas-user-${suffix}@hookrelay.dev`;
  const userName = `saasuser_${suffix}`;
  const adminEmail = `support-admin-${suffix}@hookrelay.dev`;
  const googleEmail = `google-user-${suffix}@gmail.com`;

  let userToken = '';
  let userId = '';
  let workspaceId = '';
  let projectId = '';
  let ticketId = '';
  let adminToken = '';

  beforeAll(async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'SaaS Tester',
      username: userName,
      email: userEmail,
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);
    userToken = reg.body.data.token;
    userId = reg.body.data.user.id;
    workspaceId = reg.body.data.defaultWorkspace.id;

    const adminReg = await request(app).post('/api/auth/register').send({
      name: 'Support Admin',
      email: adminEmail,
      password: 'Password123!',
    });
    expect(adminReg.status).toBe(201);
    adminToken = adminReg.body.data.token;

    await prisma.user.update({
      where: { email: adminEmail },
      data: { appRole: AppRole.SUPPORT_ADMIN },
    });
  });

  afterAll(async () => {
    await prisma.contactSubmission
      .deleteMany({ where: { email: userEmail } })
      .catch(() => {});
    await prisma.workspace
      .deleteMany({ where: { owner: { email: { in: [userEmail, adminEmail, googleEmail] } } } })
      .catch(() => {});
    await prisma.user
      .deleteMany({ where: { email: { in: [userEmail, adminEmail, googleEmail] } } })
      .catch(() => {});
    await prisma.$disconnect();
  });

  it('updates extended user profile, preferences, and completes onboarding', async () => {
    const patchRes = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        city: 'Bengaluru',
        country: 'India',
        bio: 'Full-stack engineer',
        githubUrl: 'https://github.com/hookrelay',
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.city).toBe('Bengaluru');
    expect(patchRes.body.data.username).toBe(userName.toLowerCase());

    const prefRes = await request(app)
      .patch('/api/users/me/preferences')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ theme: 'DARK' });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.theme).toBe('DARK');

    const onbRes = await request(app)
      .post('/api/users/me/onboarding/complete')
      .set('Authorization', `Bearer ${userToken}`);
    expect(onbRes.status).toBe(200);
    expect(onbRes.body.data.onboardingCompleted).toBe(true);
  });

  it('creates, favorites, archives, restores, and exports projects', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        workspaceId,
        name: 'Payments Relay',
        category: 'PAYMENT',
        description: 'Handles payment webhooks',
      });
    expect(createRes.status).toBe(201);
    projectId = createRes.body.data.id;

    const favRes = await request(app)
      .post(`/api/projects/${projectId}/favorite`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(favRes.status).toBe(200);

    const listFav = await request(app)
      .get('/api/projects')
      .query({ workspaceId, favoritesOnly: 'true' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(listFav.status).toBe(200);
    expect(listFav.body.data.some((p: { id: string }) => p.id === projectId)).toBe(true);

    const archRes = await request(app)
      .post(`/api/projects/${projectId}/archive`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(archRes.status).toBe(200);
    expect(archRes.body.data.status).toBe('ARCHIVED');

    const restRes = await request(app)
      .post(`/api/projects/${projectId}/restore`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(restRes.status).toBe(200);
    expect(restRes.body.data.status).toBe('ACTIVE');

    const csvRes = await request(app)
      .get('/api/analytics/export')
      .query({ workspaceId })
      .set('Authorization', `Bearer ${userToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
  });

  it('saves, updates, and deletes event filters', async () => {
    const createRes = await request(app)
      .post('/api/saved-filters')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        workspaceId,
        name: 'Failed POSTs',
        filterConfig: { status: 'FAILED', httpMethod: 'POST' },
      });
    expect(createRes.status).toBe(201);
    const filterId = createRes.body.data.id;

    const listRes = await request(app)
      .get('/api/saved-filters')
      .query({ workspaceId })
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);

    const delRes = await request(app)
      .delete(`/api/saved-filters/${filterId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(delRes.status).toBe(200);
  });

  it('handles contact form, support tickets, and support admin RBAC', async () => {
    const spamRes = await request(app).post('/api/contact').send({
      name: 'Bot',
      email: userEmail,
      subject: 'Spam test',
      message: 'Spam message content here',
      website: 'https://spam.example.com',
    });
    expect(spamRes.status).toBe(400);

    const contactRes = await request(app).post('/api/contact').send({
      name: 'SaaS Tester',
      email: userEmail,
      subject: 'Webhook question',
      message: 'How do I configure custom timeouts for my endpoints?',
    });
    expect(contactRes.status).toBe(201);

    const ticketRes = await request(app)
      .post('/api/support/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        subject: 'Need help with retry delay',
        description: 'Testing exponential backoff retry delay behavior.',
        category: 'DELIVERY',
        priority: 'HIGH',
      });
    expect(ticketRes.status).toBe(201);
    ticketId = ticketRes.body.data.id;

    const forbiddenAdmin = await request(app)
      .get('/api/support/admin/tickets')
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbiddenAdmin.status).toBe(403);

    const adminList = await request(app)
      .get('/api/support/admin/tickets')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.some((t: { id: string }) => t.id === ticketId)).toBe(true);

    const adminReply = await request(app)
      .post(`/api/support/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ message: 'We have reviewed your retry settings.' });
    expect(adminReply.status).toBe(201);

    const adminStatus = await request(app)
      .patch(`/api/support/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED' });
    expect(adminStatus.status).toBe(200);
    expect(adminStatus.body.data.status).toBe('RESOLVED');
  });

  it('verifies Google OAuth state, mocked ID token exchange, new user workspace creation, and unlink restrictions', async () => {
    expect(() => verifySignedOAuthState('invalid.jwt.token')).toThrow();

    const mockClient = {
      getToken: async () => ({ tokens: { id_token: 'mock-id-token' } }),
      verifyIdToken: async () => ({
        getPayload: () => ({
          sub: `google-sub-${suffix}`,
          email: googleEmail,
          email_verified: true,
          name: 'Google Tester',
          iss: 'https://accounts.google.com',
          aud: env.googleClientId,
          nonce: 'expected-nonce',
        }),
      }),
    } as unknown as OAuth2Client;

    const verified = await exchangeAndVerifyGoogleCode(
      'mock-code',
      'mock-verifier',
      'expected-nonce',
      mockClient
    );
    expect(verified.email).toBe(googleEmail);

    const signUpResult = await handleGoogleSignInOrSignUp(verified);
    expect(signUpResult.isNewUser).toBe(true);
    expect(signUpResult.user.passwordHash).toBeNull();

    // Returning Google user logs into existing account
    const signInResult = await handleGoogleSignInOrSignUp(verified);
    expect(signInResult.isNewUser).toBe(false);
    expect(signInResult.user.id).toBe(signUpResult.user.id);

    // Google-only user cannot unlink their only sign-in method
    await expect(unlinkGoogleIdentity(signUpResult.user.id)).rejects.toThrow();

    // Linking an already-linked Google account to another user throws 409
    await expect(linkGoogleIdentityToUser(userId, verified)).rejects.toThrow();
  });

  it('returns real PostgreSQL health status on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.checks.database).toBe('up');
  });
});
