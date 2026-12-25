import { Request, Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import * as eventService from '../services/eventService.js';

const ALLOWED_CONTENT_TYPES = [
  'application/json',
  'application/x-www-form-urlencoded',
  'text/plain',
];

export const receiveWebhook = asyncHandler(async (req: Request, res: Response) => {
  const token = String(req.params.token);
  const contentType = (req.get('content-type') || '').toLowerCase();

  if (
    !['GET', 'HEAD', 'DELETE'].includes(req.method) &&
    contentType &&
    !ALLOWED_CONTENT_TYPES.some((allowed) => contentType.includes(allowed))
  ) {
    throw new AppError(
      'Unsupported Content-Type. Expected application/json or form/text.',
      415,
      'UNSUPPORTED_MEDIA_TYPE'
    );
  }

  const safeHeaders: Record<string, string | string[] | undefined> = { ...req.headers };
  delete safeHeaders.authorization;
  delete safeHeaders.cookie;
  delete safeHeaders['x-api-key'];

  const requestMetadata: Prisma.InputJsonValue = {
    ip: req.ip || req.socket.remoteAddress || 'unknown',
    contentType: contentType || 'application/json',
    userAgent: req.get('user-agent') || 'unknown',
    headers: safeHeaders as Prisma.InputJsonValue,
  };

  const requestBody: Prisma.InputJsonValue =
    req.body !== undefined && req.body !== null ? req.body : {};

  const queryParams: Prisma.InputJsonValue = (req.query || {}) as Prisma.InputJsonValue;

  const result = await eventService.receiveWebhookEvent({
    token,
    httpMethod: req.method,
    requestBody,
    queryParams,
    requestMetadata,
  });

  res.status(202).json({
    success: true,
    message: 'Webhook accepted for delivery',
    data: result,
  });
});

export const listEvents = asyncHandler(async (req: Request, res: Response) => {
  const result = await eventService.listEvents(req.user!.id, req.query as never);
  res.status(200).json({ success: true, data: result });
});

export const getEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await eventService.getEventById(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: event });
});

export const getEventAttempts = asyncHandler(async (req: Request, res: Response) => {
  const attempts = await eventService.getEventAttempts(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: attempts });
});

export const replayEvent = asyncHandler(async (req: Request, res: Response) => {
  const result = await eventService.replayEvent(req.user!.id, String(req.params.id));
  res.status(202).json({
    success: true,
    message: 'Event queued for replay',
    data: result,
  });
});
