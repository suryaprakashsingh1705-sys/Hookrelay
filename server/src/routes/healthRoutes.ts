import { Router, Request, Response } from 'express';
import { Redis } from 'ioredis';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const checkedAt = new Date().toISOString();
  let databaseStatus: 'up' | 'down' = 'down';
  let redisStatus: 'up' | 'down' | 'skipped' = env.nodeEnv === 'test' ? 'skipped' : 'down';
  let outboxPending = 0;

  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseStatus = 'up';
    outboxPending = await prisma.outboxJob.count({ where: { status: 'PENDING' } });
  } catch {
    databaseStatus = 'down';
  }

  if (env.nodeEnv !== 'test') {
    const client = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 400,
      lazyConnect: true,
      retryStrategy: () => null,
    });
    client.on('error', () => {});
    try {
      await client.connect();
      const pong = await client.ping();
      redisStatus = pong === 'PONG' ? 'up' : 'down';
    } catch {
      redisStatus = 'down';
    } finally {
      client.disconnect();
    }
  }

  const healthy = databaseStatus === 'up';
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'hookrelay-api',
    status: healthy ? (redisStatus === 'down' ? 'degraded' : 'operational') : 'down',
    checks: {
      backend: 'up',
      database: databaseStatus,
      redis: redisStatus,
      outboxPending,
    },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: checkedAt,
  });
});

export default router;
