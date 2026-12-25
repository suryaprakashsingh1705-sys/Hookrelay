import http from 'http';
import { app } from './app.js';
import { env } from './config/env.js';
import { initSocketServer } from './sockets/socketServer.js';
import { logger } from './utils/logger.js';

const server = http.createServer(app);
initSocketServer(server);

server.listen(env.port, () => {
  logger.info(`HookRelay API server listening on port ${env.port}`);
});
