import { EventStatus, OutboxStatus, Prisma, WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';
import { publishOutboxJob } from '../queues/deliveryQueue.js';
import { emitRealtime } from '../sockets/socketServer.js';

export async function receiveWebhookEvent(input: {
  token: string;
  httpMethod: string;
  requestBody: Prisma.InputJsonValue;
  queryParams: Prisma.InputJsonValue;
  requestMetadata: Prisma.InputJsonValue;
}) {
  const endpoint = await prisma.endpoint.findUnique({
    where: { uniqueToken: input.token },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
    },
  });

  if (!endpoint) {
    throw new AppError('Webhook endpoint not found', 404, 'ENDPOINT_NOT_FOUND');
  }

  if (!endpoint.isActive) {
    throw new AppError('Webhook endpoint is currently disabled', 403, 'ENDPOINT_DISABLED');
  }

  const { event, outboxJob } = await prisma.$transaction(async (tx) => {
    const createdEvent = await tx.webhookEvent.create({
      data: {
        endpointId: endpoint.id,
        httpMethod: input.httpMethod.toUpperCase(),
        requestBody: input.requestBody,
        queryParams: input.queryParams,
        requestMetadata: input.requestMetadata,
        status: EventStatus.RECEIVED,
      },
    });

    const createdOutbox = await tx.outboxJob.create({
      data: {
        eventId: createdEvent.id,
        jobType: 'DELIVER_WEBHOOK',
        status: OutboxStatus.PENDING,
      },
    });

    return { event: createdEvent, outboxJob: createdOutbox };
  });

  const published = await publishOutboxJob(outboxJob.id, event.id, 1);
  const currentStatus = published ? EventStatus.QUEUED : EventStatus.RECEIVED;

  await emitRealtime(`workspace:${endpoint.project.workspaceId}`, 'event:received', {
    event: {
      ...event,
      status: currentStatus,
      endpoint: {
        id: endpoint.id,
        name: endpoint.name,
        projectId: endpoint.projectId,
        project: endpoint.project,
      },
    },
  });

  return {
    eventId: event.id,
    status: currentStatus,
    receivedAt: event.receivedAt,
  };
}

export async function listEvents(
  userId: string,
  filters: {
    workspaceId?: string;
    projectId?: string;
    endpointId?: string;
    status?: EventStatus;
    httpMethod?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    sortBy: 'receivedAt' | 'status' | 'httpMethod';
    sortOrder: 'asc' | 'desc';
    page: number;
    limit: number;
  }
) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  if (filters.workspaceId) {
    await assertWorkspaceAccess(userId, filters.workspaceId, WorkspaceRole.VIEWER);
  }

  const where: Prisma.WebhookEventWhereInput = {
    endpoint: {
      ...(filters.endpointId ? { id: filters.endpointId } : {}),
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
      project: {
        workspaceId: filters.workspaceId ? filters.workspaceId : { in: allowedWorkspaceIds },
      },
    },
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.httpMethod ? { httpMethod: filters.httpMethod } : {}),
  };

  if (filters.startDate || filters.endDate) {
    where.receivedAt = {
      ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
      ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
    };
  }

  if (filters.search) {
    where.OR = [
      { httpMethod: { contains: filters.search, mode: 'insensitive' } },
      { endpoint: { name: { contains: filters.search, mode: 'insensitive' } } },
      { endpoint: { project: { name: { contains: filters.search, mode: 'insensitive' } } } },
    ];
  }

  const skip = (filters.page - 1) * filters.limit;

  const [items, total] = await Promise.all([
    prisma.webhookEvent.findMany({
      where,
      include: {
        endpoint: {
          select: {
            id: true,
            name: true,
            uniqueToken: true,
            destinationUrl: true,
            project: {
              select: { id: true, name: true, workspaceId: true },
            },
          },
        },
        deliveryAttempts: {
          orderBy: { attemptNumber: 'desc' },
          take: 1,
        },
        _count: {
          select: { deliveryAttempts: true },
        },
      },
      orderBy: { [filters.sortBy]: filters.sortOrder },
      skip,
      take: filters.limit,
    }),
    prisma.webhookEvent.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit) || 1,
    },
  };
}

export async function getEventById(userId: string, eventId: string) {
  const event = await prisma.webhookEvent.findUnique({
    where: { id: eventId },
    include: {
      endpoint: {
        include: {
          project: { select: { id: true, name: true, workspaceId: true } },
        },
      },
      deliveryAttempts: {
        orderBy: { attemptNumber: 'asc' },
      },
    },
  });

  if (!event) {
    throw new AppError('Webhook event not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, event.endpoint.project.workspaceId, WorkspaceRole.VIEWER);
  return event;
}

export async function getEventAttempts(userId: string, eventId: string) {
  const event = await getEventById(userId, eventId);
  return event.deliveryAttempts;
}

export async function replayEvent(userId: string, eventId: string) {
  const event = await prisma.webhookEvent.findUnique({
    where: { id: eventId },
    include: {
      endpoint: {
        include: {
          project: { select: { id: true, name: true, workspaceId: true } },
        },
      },
      deliveryAttempts: {
        orderBy: { attemptNumber: 'desc' },
        take: 1,
      },
    },
  });

  if (!event) {
    throw new AppError('Webhook event not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, event.endpoint.project.workspaceId, WorkspaceRole.DEVELOPER);

  const nextAttemptNumber = (event.deliveryAttempts[0]?.attemptNumber ?? 0) + 1;

  const { updatedEvent, outboxJob } = await prisma.$transaction(async (tx) => {
    const updated = await tx.webhookEvent.update({
      where: { id: event.id },
      data: { status: EventStatus.QUEUED },
    });

    const outbox = await tx.outboxJob.create({
      data: {
        eventId: event.id,
        jobType: 'REPLAY_WEBHOOK',
        status: OutboxStatus.PENDING,
      },
    });

    return { updatedEvent: updated, outboxJob: outbox };
  });

  await publishOutboxJob(outboxJob.id, event.id, nextAttemptNumber);

  await emitRealtime(`workspace:${event.endpoint.project.workspaceId}`, 'event:updated', {
    eventId: event.id,
    status: EventStatus.QUEUED,
  });

  return {
    eventId: updatedEvent.id,
    status: updatedEvent.status,
    nextAttemptNumber,
  };
}
