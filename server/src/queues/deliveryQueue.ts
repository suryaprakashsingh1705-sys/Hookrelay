import { Queue } from 'bullmq';
import { EventStatus, OutboxStatus } from '../generated/prisma/client.js';
import { createRedisConnection } from '../config/redis.js';
import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';

export const DELIVERY_QUEUE_NAME = 'hookrelay-deliveries';

export interface DeliveryJobData {
  eventId: string;
  attemptNumber: number;
  isManualReplay?: boolean;
}

let deliveryQueue: Queue<DeliveryJobData> | null = null;

export function getDeliveryQueue(): Queue<DeliveryJobData> {
  if (!deliveryQueue) {
    const connection = createRedisConnection('bullmq-producer');
    deliveryQueue = new Queue<DeliveryJobData>(DELIVERY_QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    });
  }
  return deliveryQueue;
}

export async function enqueueDeliveryJob(
  data: DeliveryJobData,
  delayMs = 0
): Promise<boolean> {
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  try {
    const queue = getDeliveryQueue();
    const enqueuePromise = queue.add('deliver-webhook', data, {
      delay: delayMs,
      jobId: `${data.eventId}-attempt-${data.attemptNumber}-${Date.now()}`,
    });
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Redis enqueue timeout')), 1000)
    );
    await Promise.race([enqueuePromise, timeoutPromise]);
    return true;
  } catch (err) {
    logger.warn(
      `Failed to enqueue delivery job for event ${data.eventId}: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
    return false;
  }
}

export async function publishOutboxJob(outboxId: string, eventId: string, attemptNumber = 1) {
  const enqueued = await enqueueDeliveryJob({ eventId, attemptNumber });
  if (!enqueued) {
    await prisma.outboxJob
      .update({
        where: { id: outboxId },
        data: {
          attempts: { increment: 1 },
          lastError: 'Redis queue unavailable during initial publish',
        },
      })
      .catch(() => {});
    return false;
  }

  await prisma.$transaction([
    prisma.outboxJob.update({
      where: { id: outboxId },
      data: {
        status: OutboxStatus.PUBLISHED,
        processedAt: new Date(),
      },
    }),
    prisma.webhookEvent.updateMany({
      where: {
        id: eventId,
        status: EventStatus.RECEIVED,
      },
      data: {
        status: EventStatus.QUEUED,
      },
    }),
  ]);

  return true;
}

export async function flushPendingOutboxJobs(limit = 50): Promise<number> {
  const pending = await prisma.outboxJob.findMany({
    where: { status: OutboxStatus.PENDING },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });

  let published = 0;
  for (const job of pending) {
    const ok = await publishOutboxJob(job.id, job.eventId, 1);
    if (ok) published++;
  }

  return published;
}
