import { Prisma, WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';

export async function logActivity(input: {
  workspaceId: string;
  userId?: string | null;
  projectId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        workspaceId: input.workspaceId,
        userId: input.userId ?? null,
        projectId: input.projectId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  } catch {
    // Non-fatal: activity logging should not break primary operations
  }
}

export async function listActivity(
  userId: string,
  filters: {
    workspaceId?: string;
    projectId?: string;
    limit?: number;
  }
) {
  if (filters.workspaceId) {
    await assertWorkspaceAccess(userId, filters.workspaceId, WorkspaceRole.VIEWER);
  }

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  return prisma.activityLog.findMany({
    where: {
      workspaceId: filters.workspaceId ? filters.workspaceId : { in: allowedWorkspaceIds },
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
    },
    include: {
      user: { select: { id: true, name: true, email: true, profileImageUrl: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(filters.limit ?? 50, 100),
  });
}
