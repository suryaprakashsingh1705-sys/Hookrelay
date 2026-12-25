import { Redis } from 'ioredis';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let sharedConnection: Redis | null = null;

export function createRedisConnection(name = 'default'): Redis {
  const client = new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
    retryStrategy(times: number) {
      return Math.min(times * 500, 10000);
    },
  });

  client.on('error', (err: Error) => {
    logger.warn(`Redis [${name}] connection error: ${err.message}`);
  });

  client.on('connect', () => {
    logger.info(`Redis [${name}] connected`);
  });

  return client;
}

export function getRedisConnection(): Redis {
  if (!sharedConnection) {
    sharedConnection = createRedisConnection('api');
  }
  return sharedConnection;
}
