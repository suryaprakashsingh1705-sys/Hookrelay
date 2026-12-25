import { Request, Response, NextFunction } from 'express';
import { AppRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { verifyToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from '../utils/cookies.js';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const requireAuth = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  let token: string | undefined;
  let authenticatedViaCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies?.[SESSION_COOKIE_NAME]) {
    token = String(req.cookies[SESSION_COOKIE_NAME]).trim();
    authenticatedViaCookie = true;
  }

  if (!token) {
    throw new AppError('Authentication token is required', 401, 'UNAUTHORIZED');
  }

  if (authenticatedViaCookie && MUTATION_METHODS.has(req.method.toUpperCase())) {
    const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
    const csrfHeader = req.headers['x-csrf-token'];
    if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
      throw new AppError('Invalid or missing CSRF token', 403, 'CSRF_INVALID');
    }
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError('Invalid or expired authentication token', 401, 'UNAUTHORIZED');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true, appRole: true },
  });

  if (!user) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }

  req.user = user;
  next();
});

export function requireSupportAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  if (req.user.appRole !== AppRole.SUPPORT_ADMIN) {
    return next(new AppError('Support administrator permission required', 403, 'FORBIDDEN'));
  }
  return next();
}
