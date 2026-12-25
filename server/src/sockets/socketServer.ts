import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';

const REALTIME_CHANNEL = 'hookrelay:realtime';

let io: SocketIOServer | null = null;
let publisher: Redis | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.frontendUrl,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Unauthorized'));
      }

      const payload = verifyToken(token);
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId: payload.userId },
        select: { workspaceId: true },
      });

      socket.data.userId = payload.userId;
      socket.data.workspaceIds = memberships.map((m) => m.workspaceId);
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    const workspaceIds = (socket.data.workspaceIds as string[]) || [];

    socket.join(`user:${userId}`);
    for (const wsId of workspaceIds) {
      socket.join(`workspace:${wsId}`);
    }

    socket.on('join:workspace', async (workspaceId: string) => {
      const member = await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId, userId } },
      });
      if (member) {
        socket.join(`workspace:${workspaceId}`);
      }
    });
  });

  const subscriber = new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    retryStrategy: (times: number) => Math.min(times * 1000, 15000),
  });
  subscriber.on('error', (err: Error) => {
    logger.warn(`Realtime Redis subscriber error: ${err.message}`);
  });
  subscriber
    .connect()
    .then(() => subscriber.subscribe(REALTIME_CHANNEL))
    .catch((err: Error) => {
      logger.warn(`Realtime Redis subscriber unavailable: ${err.message}`);
    });

  subscriber.on('message', (_channel: string, message: string) => {
    try {
      const parsed = JSON.parse(message) as { room: string; event: string; payload: unknown };
      io?.to(parsed.room).emit(parsed.event, parsed.payload);
    } catch (err) {
      logger.warn('Failed to parse realtime pubsub message', err);
    }
  });

  logger.info('Socket.IO server initialized');
  return io;
}

function getPublisher(): Redis {
  if (!publisher) {
    publisher = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 500,
      lazyConnect: true,
      retryStrategy: () => null,
    });
    publisher.on('error', () => {
      // handled gracefully
    });
  }
  return publisher;
}

export async function emitRealtime(room: string, event: string, payload: unknown) {
  if (io) {
    io.to(room).emit(event, payload);
    return;
  }

  if (process.env.NODE_ENV === 'test') {
    return;
  }

  try {
    const pub = getPublisher();
    if (pub.status === 'wait') {
      await pub.connect();
    }
    if (pub.status === 'ready') {
      await pub.publish(REALTIME_CHANNEL, JSON.stringify({ room, event, payload }));
    }
  } catch {
    // Non-fatal if Redis is down
  }
}
