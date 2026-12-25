import http from 'http';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { processDelivery } from '../../src/services/deliveryService.js';
import { deleteUploadedAssetByUrl } from '../../src/services/storageService.js';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('E2E User Journey & Multi-Tenant Isolation', () => {
  const suffix = Date.now();
  const userAEmail = `journey-a-${suffix}@hookrelay.dev`;
  const userBEmail = `journey-b-${suffix}@hookrelay.dev`;

  let tokenA = '';
  let tokenB = '';
  let workspaceA2Id = '';
  let projectAId = '';
  let endpointToken = '';
  let eventId = '';
  let avatarUrl = '';
  let projectImageUrl = '';

  let destServer: http.Server;
  let destUrl = '';

  beforeAll(async () => {
    destServer = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    await new Promise<void>((resolve) => {
      destServer.listen(0, '127.0.0.1', () => {
        const addr = destServer.address() as { port: number };
        destUrl = `http://127.0.0.1:${addr.port}/hook`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await deleteUploadedAssetByUrl(avatarUrl);
    await deleteUploadedAssetByUrl(projectImageUrl);
    await prisma.workspace
      .deleteMany({ where: { owner: { email: { in: [userAEmail, userBEmail] } } } })
      .catch(() => {});
    await prisma.user
      .deleteMany({ where: { email: { in: [userAEmail, userBEmail] } } })
      .catch(() => {});
    await new Promise<void>((resolve) => destServer.close(() => resolve()));
    await prisma.$disconnect();
  });

  it('completes the full 22-step user journey and enforces workspace isolation', async () => {
    // 1. Register user A and user B
    const regA = await request(app).post('/api/auth/register').send({
      name: 'Journey User A',
      username: `journeya_${suffix}`,
      email: userAEmail,
      password: 'Password123!',
    });
    expect(regA.status).toBe(201);

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Journey User B',
      username: `journeyb_${suffix}`,
      email: userBEmail,
      password: 'Password123!',
    });
    expect(regB.status).toBe(201);
    tokenB = regB.body.data.token;

    // 2. Sign in as User A
    const loginA = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'Password123!',
    });
    expect(loginA.status).toBe(200);
    tokenA = loginA.body.data.token;

    // 3. Complete onboarding
    const onb = await request(app)
      .post('/api/users/me/onboarding/complete')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(onb.status).toBe(200);
    expect(onb.body.data.onboardingCompleted).toBe(true);

    // 4. Update profile
    const prof = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ city: 'Pune', state: 'MH', country: 'India' });
    expect(prof.status).toBe(200);
    expect(prof.body.data.city).toBe('Pune');

    // 5. Upload profile image
    const avatarRes = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('image', TINY_PNG, 'avatar.png');
    expect(avatarRes.status).toBe(200);
    avatarUrl = avatarRes.body.data.profileImageUrl;
    expect(avatarUrl).toContain('/uploads/');

    // 6. Create workspace
    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Journey Production WS' });
    expect(wsRes.status).toBe(201);
    workspaceA2Id = wsRes.body.data.id;

    // 7. Create project
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ workspaceId: workspaceA2Id, name: 'Billing Hooks', category: 'PAYMENT' });
    expect(projRes.status).toBe(201);
    projectAId = projRes.body.data.id;

    // 8. Upload project image
    const projImgRes = await request(app)
      .post(`/api/projects/${projectAId}/image`)
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('image', TINY_PNG, 'logo.png');
    expect(projImgRes.status).toBe(200);
    projectImageUrl = projImgRes.body.data.imageUrl;
    expect(projectImageUrl).toContain('/uploads/');

    // 9-10. Create endpoint & destination URL
    const epRes = await request(app)
      .post('/api/endpoints')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ projectId: projectAId, name: 'Main Hook', destinationUrl: destUrl });
    expect(epRes.status).toBe(201);
    endpointToken = epRes.body.data.uniqueToken;

    // 11. Send sample webhook
    const hookRes = await request(app)
      .post(`/hooks/${endpointToken}`)
      .send({ type: 'invoice.paid', amount: 1200 });
    expect(hookRes.status).toBe(202);
    eventId = hookRes.body.data.eventId;

    // 12-14. Process delivery & inspect event + delivery attempt
    const delivery = await processDelivery(eventId, 1);
    expect(delivery?.status).toBe('DELIVERED');

    const evRes = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(evRes.status).toBe(200);
    expect(evRes.body.data.deliveryAttempts.length).toBe(1);

    // 15. Replay event
    const replayRes = await request(app)
      .post(`/api/events/${eventId}/replay`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(replayRes.status).toBe(202);

    // 16-17. View analytics & export CSV
    const analyticsRes = await request(app)
      .get('/api/analytics')
      .query({ workspaceId: workspaceA2Id })
      .set('Authorization', `Bearer ${tokenA}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.summary.totalEvents).toBe(1);

    const csvRes = await request(app)
      .get('/api/analytics/export')
      .query({ workspaceId: workspaceA2Id })
      .set('Authorization', `Bearer ${tokenA}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Billing Hooks');

    // 18-19. Create support ticket & switch theme
    const ticketRes = await request(app)
      .post('/api/support/tickets')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        subject: 'Journey ticket',
        description: 'Testing full end-to-end support ticket persistence.',
      });
    expect(ticketRes.status).toBe(201);

    const themeRes = await request(app)
      .patch('/api/users/me/preferences')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ theme: 'LIGHT' });
    expect(themeRes.status).toBe(200);

    // 20-22. Logout, login again, verify persisted data
    const logoutRes = await request(app).post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const relogin = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'Password123!',
    });
    expect(relogin.status).toBe(200);
    expect(relogin.body.data.user.city).toBe('Pune');
    expect(relogin.body.data.user.preferences.theme).toBe('LIGHT');

    // Workspace isolation: User B cannot access User A's project or workspace analytics
    const forbiddenProj = await request(app)
      .get(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbiddenProj.status).toBe(403);

    const forbiddenAnalytics = await request(app)
      .get('/api/analytics')
      .query({ workspaceId: workspaceA2Id })
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbiddenAnalytics.status).toBe(403);
  });
});
