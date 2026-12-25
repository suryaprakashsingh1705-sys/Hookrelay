import { WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const ROLE_RANK: Record<WorkspaceRole, number> = {
  VIEWER: 1,
  DEVELOPER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export function hasRequiredRole(userRole: WorkspaceRole, minRole: WorkspaceRole): boolean {
  return ROLE_RANK[userRole] >= ROLE_RANK[minRole];
}

export async function assertWorkspaceAccess(
  userId: string,
  workspaceId: string,
  minRole: WorkspaceRole = WorkspaceRole.VIEWER
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
  });

  if (!membership) {
    throw new AppError('You do not have access to this workspace', 403, 'FORBIDDEN');
  }

  if (!hasRequiredRole(membership.role, minRole)) {
    throw new AppError(
      `Insufficient permissions. Required role: ${minRole}`,
      403,
      'FORBIDDEN'
    );
  }

  return membership;
}
