import http from 'http';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { processDelivery } from '../../src/services/deliveryService.js';

describe('Integration: HookRelay End-to-End API & Delivery', () => {
  const uniqueSuffix = Date.now();
  const ownerEmail = `test-owner-${uniqueSuffix}@hookrelay.dev`;
  const viewerEmail = `test-viewer-${uniqueSuffix}@hookrelay.dev`;

  let ownerToken = '';
  let viewerToken = '';
  let workspaceId = '';
  let projectId = '';
  let endpointId = '';
  let endpointToken = '';
  let eventId = '';

  let mockDestServer: http.Server;
  let mockDestUrl = '';
  let shouldFailDestination = false;

  beforeAll(async () => {
    mockDestServer = http.createServer((req, res) => {
      if (shouldFailDestination) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Service Unavailable' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ received: true, path: req.url }));
    });

    await new Promise<void>((resolve) => {
      mockDestServer.listen(0, '127.0.0.1', () => {
        const addr = mockDestServer.address() as { port: number };
        mockDestUrl = `http://127.0.0.1:${addr.port}/webhook`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await prisma.workspace
      .deleteMany({
        where: { owner: { email: { in: [ownerEmail, viewerEmail] } } },
      })
      .catch(() => {});
    await prisma.user
      .deleteMany({ where: { email: { in: [ownerEmail, viewerEmail] } } })
      .catch(() => {});
    await new Promise<void>((resolve) => mockDestServer.close(() => resolve()));
    await prisma.$disconnect();
  });

  it('registers and logs in a user with a default workspace', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Test Owner',
      email: ownerEmail,
      password: 'Password123!',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.token).toBeTruthy();
    workspaceId = regRes.body.data.defaultWorkspace.id;

    const loginRes = await request(app).post('/api/auth/login').send({
      email: ownerEmail,
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    ownerToken = loginRes.body.data.token;
  });

  it('creates a project and a unique webhook endpoint', async () => {
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        workspaceId,
        name: 'Test Billing Project',
        description: 'Integration test project',
      });

    expect(projRes.status).toBe(201);
    projectId = projRes.body.data.id;

    const epRes = await request(app)
      .post('/api/endpoints')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        projectId,
        name: 'Test Endpoint',
        destinationUrl: mockDestUrl,
        maxRetries: 2,
        retryDelay: 1000,
        timeout: 5000,
      });

    expect(epRes.status).toBe(201);
    endpointId = epRes.body.data.id;
    endpointToken = epRes.body.data.uniqueToken;
    expect(endpointToken).toMatch(/^wh_/);
  });

  it('receives and persists an incoming webhook event', async () => {
    const hookRes = await request(app)
      .post(`/hooks/${endpointToken}?source=stripe`)
      .send({ type: 'payment.success', amount: 2500 });

    expect(hookRes.status).toBe(202);
    eventId = hookRes.body.data.eventId;
    expect(eventId).toBeTruthy();

    const eventRes = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(eventRes.status).toBe(200);
    expect(eventRes.body.data.httpMethod).toBe('POST');
    expect(eventRes.body.data.requestBody).toEqual({ type: 'payment.success', amount: 2500 });
    expect(eventRes.body.data.queryParams).toEqual({ source: 'stripe' });
  });

  it('records failed delivery attempts and triggers retry status, then succeeds on manual replay', async () => {
    shouldFailDestination = true;
    const failResult = await processDelivery(eventId, 1, false);
    expect(failResult?.status).toBe('RETRYING');

    const attemptsAfterFail = await request(app)
      .get(`/api/events/${eventId}/attempts`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(attemptsAfterFail.status).toBe(200);
    expect(attemptsAfterFail.body.data.length).toBe(1);
    expect(attemptsAfterFail.body.data[0].status).toBe('FAILED');
    expect(attemptsAfterFail.body.data[0].responseCode).toBe(503);
    expect(attemptsAfterFail.body.data[0].failureReason).toContain('503');

    shouldFailDestination = false;
    const replayRes = await request(app)
      .post(`/api/events/${eventId}/replay`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(replayRes.status).toBe(202);
    expect(replayRes.body.data.nextAttemptNumber).toBe(2);

    const successResult = await processDelivery(eventId, 2, true);
    expect(successResult?.status).toBe('DELIVERED');

    const attemptsAfterSuccess = await request(app)
      .get(`/api/events/${eventId}/attempts`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(attemptsAfterSuccess.body.data.length).toBe(2);
    expect(attemptsAfterSuccess.body.data[1].status).toBe('SUCCESS');
    expect(attemptsAfterSuccess.body.data[1].responseCode).toBe(200);
  });

  it('calculates PostgreSQL analytics accurately', async () => {
    const analyticsRes = await request(app)
      .get(`/api/analytics?workspaceId=${workspaceId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.summary.totalEvents).toBe(1);
    expect(analyticsRes.body.data.summary.deliveredCount).toBe(1);
    expect(analyticsRes.body.data.summary.successRate).toBe(100);
    expect(analyticsRes.body.data.projectDistribution[0].name).toBe('Test Billing Project');
  });

  it('enforces workspace permissions for invited VIEWER members', async () => {
    const viewerReg = await request(app).post('/api/auth/register').send({
      name: 'Test Viewer',
      email: viewerEmail,
      password: 'Password123!',
    });
    viewerToken = viewerReg.body.data.token;

    const inviteRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/members`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: viewerEmail, role: 'VIEWER' });
    expect(inviteRes.status).toBe(201);
    const invitationId = inviteRes.body.data.id;

    const acceptRes = await request(app)
      .post(`/api/workspaces/invitations/${invitationId}/respond`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ accept: true });
    expect(acceptRes.status).toBe(200);

    const readProj = await request(app)
      .get(`/api/projects?workspaceId=${workspaceId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(readProj.status).toBe(200);

    const createProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ workspaceId, name: 'Unauthorized Project' });
    expect(createProj.status).toBe(403);
  });
});
