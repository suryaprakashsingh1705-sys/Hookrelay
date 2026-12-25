import 'dotenv/config';
import { Worker } from 'bullmq';
import { createRedisConnection } from '../config/redis.js';
import {
  DELIVERY_QUEUE_NAME,
  DeliveryJobData,
  flushPendingOutboxJobs,
} from '../queues/deliveryQueue.js';
import { processDelivery } from '../services/deliveryService.js';
import { logger } from '../utils/logger.js';

const connection = createRedisConnection('bullmq-worker');

const worker = new Worker<DeliveryJobData>(
  DELIVERY_QUEUE_NAME,
  async (job) => {
    const { eventId, attemptNumber, isManualReplay } = job.data;
    logger.info(`Processing delivery job ${job.id}`, { eventId, attemptNumber });
    await processDelivery(eventId, attemptNumber, Boolean(isManualReplay));
  },
  {
    connection,
    concurrency: 10,
  }
);

worker.on('completed', (job) => {
  logger.info(`Completed delivery job ${job.id}`);
});

worker.on('failed', (job, err) => {
  logger.error(`Delivery job ${job?.id} threw error`, { message: err.message });
});

const outboxTimer = setInterval(async () => {
  try {
    const count = await flushPendingOutboxJobs();
    if (count > 0) {
      logger.info(`Flushed ${count} pending outbox jobs to queue`);
    }
  } catch (err) {
    logger.warn('Outbox flush error', err instanceof Error ? err.message : err);
  }
}, 5000);

async function shutdown() {
  logger.info('Shutting down HookRelay delivery worker...');
  clearInterval(outboxTimer);
  await worker.close();
  await connection.quit();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

logger.info('HookRelay delivery worker started');
