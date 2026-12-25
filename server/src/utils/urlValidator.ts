import { env } from '../config/env.js';
import { AppError } from './AppError.js';

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /^fc00:/i,
  /^fd[0-9a-f]{2}:/i,
  /^fe80:/i,
];

export function isPrivateOrInternalHost(host: string): boolean {
  const normalized = host.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    normalized === 'localhost' ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.internal') ||
    PRIVATE_IP_PATTERNS.some((pattern) => pattern.test(normalized))
  );
}

export function assertSafeDestinationUrl(rawUrl: string): void {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid destination URL', 400, 'INVALID_DESTINATION_URL');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new AppError('Destination URL must use HTTP or HTTPS', 400, 'INVALID_DESTINATION_URL');
  }

  // Allow loopback/private destinations only in test environment or when explicitly enabled in development
  const allowLocalInDev = env.nodeEnv === 'development' && env.allowLocalDestinations;
  if (env.nodeEnv !== 'test' && !allowLocalInDev) {
    if (isPrivateOrInternalHost(parsed.hostname)) {
      throw new AppError(
        'Private, loopback, and internal network destination URLs are restricted by default.',
        400,
        'RESTRICTED_DESTINATION_URL'
      );
    }
  }
}
