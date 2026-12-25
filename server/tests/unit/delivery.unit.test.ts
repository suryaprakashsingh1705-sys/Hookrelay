import { describe, it, expect } from 'vitest';
import { calculateRetryDelay, isRetryableHttpStatus } from '../../src/services/deliveryService.js';
import { hasRequiredRole } from '../../src/middleware/workspaceMiddleware.js';
import { WorkspaceRole } from '../../src/generated/prisma/client.js';

describe('Unit: Retry Exponential Backoff & Retryability', () => {
  it('computes exponential backoff delays accurately', () => {
    expect(calculateRetryDelay(5000, 1)).toBe(5000);
    expect(calculateRetryDelay(5000, 2)).toBe(10000);
    expect(calculateRetryDelay(5000, 3)).toBe(20000);
    expect(calculateRetryDelay(5000, 4)).toBe(40000);
  });

  it('retries 5xx, 408, 429, and network errors, while skipping permanent 4xx', () => {
    expect(isRetryableHttpStatus(null)).toBe(true);
    expect(isRetryableHttpStatus(500)).toBe(true);
    expect(isRetryableHttpStatus(503)).toBe(true);
    expect(isRetryableHttpStatus(429)).toBe(true);
    expect(isRetryableHttpStatus(408)).toBe(true);
    expect(isRetryableHttpStatus(400)).toBe(false);
    expect(isRetryableHttpStatus(404)).toBe(false);
  });
});

describe('Unit: Workspace Role Hierarchy', () => {
  it('enforces OWNER > ADMIN > DEVELOPER > VIEWER', () => {
    expect(hasRequiredRole(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)).toBe(true);
    expect(hasRequiredRole(WorkspaceRole.ADMIN, WorkspaceRole.DEVELOPER)).toBe(true);
    expect(hasRequiredRole(WorkspaceRole.DEVELOPER, WorkspaceRole.VIEWER)).toBe(true);
    expect(hasRequiredRole(WorkspaceRole.VIEWER, WorkspaceRole.DEVELOPER)).toBe(false);
    expect(hasRequiredRole(WorkspaceRole.DEVELOPER, WorkspaceRole.ADMIN)).toBe(false);
    expect(hasRequiredRole(WorkspaceRole.ADMIN, WorkspaceRole.OWNER)).toBe(false);
  });
});
