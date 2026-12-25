import axios, { AxiosError } from 'axios';
import { DeliveryStatus, EventStatus, NotificationType } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { enqueueDeliveryJob } from '../queues/deliveryQueue.js';
import { emitRealtime } from '../sockets/socketServer.js';
import { logger } from '../utils/logger.js';
import { assertSafeDestinationUrl } from '../utils/urlValidator.js';

export function calculateRetryDelay(baseDelayMs: number, failedAttemptNumber: number): number {
  return baseDelayMs * Math.pow(2, Math.max(0, failedAttemptNumber - 1));
}

export function isRetryableHttpStatus(statusCode: number | null): boolean {
  if (statusCode === null) return true; // network/timeout
  if (statusCode >= 500) return true;
  if (statusCode === 408 || statusCode === 429) return true;
  return false; // 4xx client errors (except 408/429) are permanent failures
}

export async function processDelivery(
  eventId: string,
  attemptNumber: number,
  isManualReplay = false
) {
  const event = await prisma.webhookEvent.findUnique({
    where: { id: eventId },
    include: {
      endpoint: {
        include: {
          project: {
            include: {
              workspace: {
                include: {
                  members: { select: { userId: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!event) {
    logger.warn(`Delivery skipped: event ${eventId} not found`);
    return null;
  }

  const { endpoint } = event;
  const workspaceId = endpoint.project.workspaceId;
  const memberUserIds = endpoint.project.workspace.members.map((m) => m.userId);

  await prisma.webhookEvent.update({
    where: { id: event.id },
    data: { status: EventStatus.PROCESSING },
  });

  await emitRealtime(`workspace:${workspaceId}`, 'event:updated', {
    eventId: event.id,
    status: EventStatus.PROCESSING,
    attemptNumber,
  });

  const startedAt = new Date();
  const attempt = await prisma.deliveryAttempt.create({
    data: {
      eventId: event.id,
      attemptNumber,
      status: DeliveryStatus.PENDING,
      startedAt,
    },
  });

  let responseCode: number | null = null;
  let failureReason: string | null = null;
  let succeeded = false;

  try {
    assertSafeDestinationUrl(endpoint.destinationUrl);
    const method = event.httpMethod.toUpperCase();
    const hasBody = !['GET', 'HEAD'].includes(method);

    const response = await axios.request({
      url: endpoint.destinationUrl,
      method,
      params:
        event.queryParams && typeof event.queryParams === 'object'
          ? (event.queryParams as Record<string, unknown>)
          : undefined,
      data: hasBody ? event.requestBody : undefined,
      timeout: endpoint.timeout,
      maxRedirects: 0,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'HookRelay-Dispatcher/1.0',
        'X-HookRelay-Event-Id': event.id,
        'X-HookRelay-Attempt': String(attemptNumber),
      },
      validateStatus: () => true,
    });

    responseCode = response.status;

    if (response.status >= 200 && response.status < 300) {
      succeeded = true;
    } else {
      failureReason = `Destination returned HTTP ${response.status}`;
    }
  } catch (err) {
    const axiosErr = err as AxiosError;
    responseCode = axiosErr.response?.status ?? null;
    failureReason = axiosErr.message || 'Network or timeout error during delivery';
  }

  const completedAt = new Date();
  const durationMs = completedAt.getTime() - startedAt.getTime();

  const updatedAttempt = await prisma.deliveryAttempt.update({
    where: { id: attempt.id },
    data: {
      status: succeeded ? DeliveryStatus.SUCCESS : DeliveryStatus.FAILED,
      responseCode,
      failureReason,
      durationMs,
      completedAt,
    },
  });

  if (succeeded) {
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: { status: EventStatus.DELIVERED },
    });

    if (attemptNumber > 1 && memberUserIds.length > 0) {
      const msg = `Event ${event.id.slice(0, 8)} recovered on attempt #${attemptNumber} for endpoint "${endpoint.name}".`;
      await prisma.notification.createMany({
        data: memberUserIds.map((userId) => ({
          userId,
          type: NotificationType.DELIVERY_RECOVERED,
          message: msg,
        })),
      });
      for (const uid of memberUserIds) {
        await emitRealtime(`user:${uid}`, 'notification:new', {
          type: NotificationType.DELIVERY_RECOVERED,
          message: msg,
        });
      }
    }

    await emitRealtime(`workspace:${workspaceId}`, 'event:updated', {
      eventId: event.id,
      status: EventStatus.DELIVERED,
      attempt: updatedAttempt,
    });

    return { status: EventStatus.DELIVERED, attempt: updatedAttempt };
  }

  const shouldRetry =
    !isManualReplay &&
    attemptNumber <= endpoint.maxRetries &&
    isRetryableHttpStatus(responseCode);

  if (shouldRetry) {
    const nextAttempt = attemptNumber + 1;
    const delayMs = calculateRetryDelay(endpoint.retryDelay, attemptNumber);

    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: { status: EventStatus.RETRYING },
    });

    await enqueueDeliveryJob({ eventId: event.id, attemptNumber: nextAttempt }, delayMs);

    await emitRealtime(`workspace:${workspaceId}`, 'event:updated', {
      eventId: event.id,
      status: EventStatus.RETRYING,
      attempt: updatedAttempt,
      nextRetryInMs: delayMs,
    });

    return { status: EventStatus.RETRYING, attempt: updatedAttempt, nextRetryInMs: delayMs };
  }

  await prisma.webhookEvent.update({
    where: { id: event.id },
    data: { status: EventStatus.FAILED },
  });

  if (memberUserIds.length > 0) {
    const msg = `Event ${event.id.slice(0, 8)} failed delivery to "${endpoint.name}" (${failureReason || 'Error'}).`;
    await prisma.notification.createMany({
      data: memberUserIds.map((userId) => ({
        userId,
        type: NotificationType.DELIVERY_FAILED,
        message: msg,
      })),
    });
    for (const uid of memberUserIds) {
      await emitRealtime(`user:${uid}`, 'notification:new', {
        type: NotificationType.DELIVERY_FAILED,
        message: msg,
      });
    }
  }

  await emitRealtime(`workspace:${workspaceId}`, 'event:updated', {
    eventId: event.id,
    status: EventStatus.FAILED,
    attempt: updatedAttempt,
  });

  return { status: EventStatus.FAILED, attempt: updatedAttempt };
}
