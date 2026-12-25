import { DeliveryStatus, EventStatus, Prisma, WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';

export interface AnalyticsFilters {
  workspaceId?: string;
  projectId?: string;
  startDate?: string;
  endDate?: string;
}

export async function getAnalytics(userId: string, filters: AnalyticsFilters) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  if (filters.workspaceId) {
    await assertWorkspaceAccess(userId, filters.workspaceId, WorkspaceRole.VIEWER);
  }

  const targetWorkspaceIds = filters.workspaceId ? [filters.workspaceId] : allowedWorkspaceIds;

  if (targetWorkspaceIds.length === 0) {
    return {
      summary: {
        totalEvents: 0,
        deliveredCount: 0,
        failedCount: 0,
        pendingCount: 0,
        retryCount: 0,
        recoveryCount: 0,
        successRate: 0,
        avgDeliveryTimeMs: 0,
      },
      eventsOverTime: [],
      projectDistribution: [],
      eventsByMethod: [],
      eventsByEndpoint: [],
    };
  }

  const dateFilter: Prisma.DateTimeFilter = {};
  if (filters.startDate) dateFilter.gte = new Date(filters.startDate);
  if (filters.endDate) dateFilter.lte = new Date(filters.endDate);

  const eventWhere: Prisma.WebhookEventWhereInput = {
    endpoint: {
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
      project: {
        workspaceId: { in: targetWorkspaceIds },
      },
    },
    ...(filters.startDate || filters.endDate ? { receivedAt: dateFilter } : {}),
  };

  const [
    totalEvents,
    deliveredCount,
    failedCount,
    pendingCount,
    retryCount,
    recoveryCount,
    avgAgg,
    projects,
    methodGroups,
    endpointCounts,
  ] = await Promise.all([
    prisma.webhookEvent.count({ where: eventWhere }),
    prisma.webhookEvent.count({ where: { ...eventWhere, status: EventStatus.DELIVERED } }),
    prisma.webhookEvent.count({ where: { ...eventWhere, status: EventStatus.FAILED } }),
    prisma.webhookEvent.count({
      where: {
        ...eventWhere,
        status: {
          in: [
            EventStatus.RECEIVED,
            EventStatus.QUEUED,
            EventStatus.PROCESSING,
            EventStatus.RETRYING,
          ],
        },
      },
    }),
    prisma.deliveryAttempt.count({
      where: {
        attemptNumber: { gt: 1 },
        event: eventWhere,
      },
    }),
    prisma.deliveryAttempt.count({
      where: {
        attemptNumber: { gt: 1 },
        status: DeliveryStatus.SUCCESS,
        event: eventWhere,
      },
    }),
    prisma.deliveryAttempt.aggregate({
      where: {
        durationMs: { not: null },
        event: eventWhere,
      },
      _avg: { durationMs: true },
    }),
    prisma.project.findMany({
      where: {
        workspaceId: { in: targetWorkspaceIds },
        ...(filters.projectId ? { id: filters.projectId } : {}),
      },
      select: {
        id: true,
        name: true,
        endpoints: {
          select: {
            _count: { select: { events: true } },
          },
        },
      },
    }),
    prisma.webhookEvent.groupBy({
      by: ['httpMethod'],
      where: eventWhere,
      _count: { id: true },
    }),
    prisma.endpoint.findMany({
      where: {
        ...(filters.projectId ? { projectId: filters.projectId } : {}),
        project: { workspaceId: { in: targetWorkspaceIds } },
      },
      select: {
        id: true,
        name: true,
        _count: { select: { events: true } },
      },
      take: 10,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const completedCount = deliveredCount + failedCount;
  const successRate =
    completedCount > 0 ? Number(((deliveredCount / completedCount) * 100).toFixed(1)) : 0;
  const avgDeliveryTimeMs = Math.round(avgAgg._avg.durationMs ?? 0);

  const start = filters.startDate
    ? new Date(filters.startDate)
    : new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const end = filters.endDate ? new Date(filters.endDate) : new Date();

  const rawTimeSeries = await prisma.$queryRaw<
    Array<{ day: Date; total: bigint; delivered: bigint; failed: bigint; avgDuration: number | null }>
  >`
    SELECT
      date_trunc('day', we.received_at) AS day,
      COUNT(DISTINCT we.id)::bigint AS total,
      COUNT(DISTINCT we.id) FILTER (WHERE we.status = 'DELIVERED')::bigint AS delivered,
      COUNT(DISTINCT we.id) FILTER (WHERE we.status = 'FAILED')::bigint AS failed,
      ROUND(AVG(da.duration_ms))::float AS "avgDuration"
    FROM webhook_events we
    INNER JOIN endpoints ep ON ep.id = we.endpoint_id
    INNER JOIN projects p ON p.id = ep.project_id
    LEFT JOIN delivery_attempts da ON da.event_id = we.id
    WHERE p.workspace_id::text = ANY(${targetWorkspaceIds})
      AND we.received_at >= ${start}
      AND we.received_at <= ${end}
    GROUP BY day
    ORDER BY day ASC
  `;

  const eventsOverTime = rawTimeSeries.map((row) => ({
    date: row.day.toISOString().slice(0, 10),
    total: Number(row.total),
    delivered: Number(row.delivered),
    failed: Number(row.failed),
    avgDurationMs: Math.round(row.avgDuration ?? 0),
  }));

  const projectDistribution = projects.map((p) => ({
    projectId: p.id,
    name: p.name,
    events: p.endpoints.reduce((sum, ep) => sum + ep._count.events, 0),
  }));

  const eventsByMethod = methodGroups.map((m) => ({
    method: m.httpMethod,
    count: m._count.id,
  }));

  const eventsByEndpoint = endpointCounts.map((ep) => ({
    endpointId: ep.id,
    name: ep.name,
    events: ep._count.events,
  }));

  return {
    summary: {
      totalEvents,
      deliveredCount,
      failedCount,
      pendingCount,
      retryCount,
      recoveryCount,
      successRate,
      avgDeliveryTimeMs,
    },
    eventsOverTime,
    projectDistribution,
    eventsByMethod,
    eventsByEndpoint,
  };
}

export async function exportEventsCsv(userId: string, filters: AnalyticsFilters): Promise<string> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  if (filters.workspaceId) {
    await assertWorkspaceAccess(userId, filters.workspaceId, WorkspaceRole.VIEWER);
  }

  const targetWorkspaceIds = filters.workspaceId ? [filters.workspaceId] : allowedWorkspaceIds;
  if (targetWorkspaceIds.length === 0) {
    return 'eventId,project,endpoint,method,status,attempts,receivedAt\n';
  }

  const dateFilter: Prisma.DateTimeFilter = {};
  if (filters.startDate) dateFilter.gte = new Date(filters.startDate);
  if (filters.endDate) dateFilter.lte = new Date(filters.endDate);

  const events = await prisma.webhookEvent.findMany({
    where: {
      endpoint: {
        ...(filters.projectId ? { projectId: filters.projectId } : {}),
        project: { workspaceId: { in: targetWorkspaceIds } },
      },
      ...(filters.startDate || filters.endDate ? { receivedAt: dateFilter } : {}),
    },
    include: {
      endpoint: {
        select: {
          name: true,
          project: { select: { name: true } },
        },
      },
      _count: { select: { deliveryAttempts: true } },
    },
    orderBy: { receivedAt: 'desc' },
    take: 2000,
  });

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const lines = ['eventId,project,endpoint,method,status,attempts,receivedAt'];
  for (const ev of events) {
    lines.push(
      [
        escapeCsv(ev.id),
        escapeCsv(ev.endpoint.project.name),
        escapeCsv(ev.endpoint.name),
        escapeCsv(ev.httpMethod),
        escapeCsv(ev.status),
        String(ev._count.deliveryAttempts),
        escapeCsv(ev.receivedAt.toISOString()),
      ].join(',')
    );
  }
  return lines.join('\n');
}
