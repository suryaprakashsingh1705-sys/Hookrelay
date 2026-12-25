import crypto from 'crypto';
import { WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';
import { assertSafeDestinationUrl } from '../utils/urlValidator.js';

function attachWebhookUrl<T extends { uniqueToken: string }>(endpoint: T) {
  return {
    ...endpoint,
    webhookUrl: `${env.publicBaseUrl}/hooks/${endpoint.uniqueToken}`,
  };
}

export async function listEndpoints(
  userId: string,
  filters: { projectId?: string; workspaceId?: string }
) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  if (filters.workspaceId) {
    await assertWorkspaceAccess(userId, filters.workspaceId, WorkspaceRole.VIEWER);
  }

  if (filters.projectId) {
    const project = await prisma.project.findUnique({ where: { id: filters.projectId } });
    if (!project) throw new AppError('Project not found', 404, 'NOT_FOUND');
    await assertWorkspaceAccess(userId, project.workspaceId, WorkspaceRole.VIEWER);
  }

  const endpoints = await prisma.endpoint.findMany({
    where: {
      projectId: filters.projectId,
      project: {
        workspaceId: filters.workspaceId ? filters.workspaceId : { in: allowedWorkspaceIds },
      },
    },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
      _count: { select: { events: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return endpoints.map(attachWebhookUrl);
}

export async function createEndpoint(
  userId: string,
  input: {
    projectId: string;
    name: string;
    destinationUrl: string;
    isActive: boolean;
    maxRetries: number;
    retryDelay: number;
    timeout: number;
  }
) {
  assertSafeDestinationUrl(input.destinationUrl);

  const project = await prisma.project.findUnique({ where: { id: input.projectId } });
  if (!project) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, project.workspaceId, WorkspaceRole.DEVELOPER);

  const uniqueToken = `wh_${crypto.randomBytes(12).toString('hex')}`;

  const endpoint = await prisma.endpoint.create({
    data: {
      projectId: input.projectId,
      name: input.name,
      uniqueToken,
      destinationUrl: input.destinationUrl,
      isActive: input.isActive,
      maxRetries: input.maxRetries,
      retryDelay: input.retryDelay,
      timeout: input.timeout,
    },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
    },
  });

  return attachWebhookUrl(endpoint);
}

export async function getEndpointById(userId: string, endpointId: string) {
  const endpoint = await prisma.endpoint.findUnique({
    where: { id: endpointId },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
      _count: { select: { events: true } },
    },
  });

  if (!endpoint) {
    throw new AppError('Endpoint not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, endpoint.project.workspaceId, WorkspaceRole.VIEWER);
  return attachWebhookUrl(endpoint);
}

export async function updateEndpoint(
  userId: string,
  endpointId: string,
  input: {
    name?: string;
    destinationUrl?: string;
    isActive?: boolean;
    maxRetries?: number;
    retryDelay?: number;
    timeout?: number;
  }
) {
  if (input.destinationUrl) {
    assertSafeDestinationUrl(input.destinationUrl);
  }

  const existing = await prisma.endpoint.findUnique({
    where: { id: endpointId },
    include: { project: true },
  });

  if (!existing) {
    throw new AppError('Endpoint not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.project.workspaceId, WorkspaceRole.DEVELOPER);

  const updated = await prisma.endpoint.update({
    where: { id: endpointId },
    data: input,
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
    },
  });

  return attachWebhookUrl(updated);
}

export async function deleteEndpoint(userId: string, endpointId: string) {
  const existing = await prisma.endpoint.findUnique({
    where: { id: endpointId },
    include: { project: true },
  });

  if (!existing) {
    throw new AppError('Endpoint not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.project.workspaceId, WorkspaceRole.ADMIN);
  await prisma.endpoint.delete({ where: { id: endpointId } });
}
