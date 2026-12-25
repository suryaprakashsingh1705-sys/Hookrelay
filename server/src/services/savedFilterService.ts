import { Prisma, WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';

export async function listSavedFilters(userId: string, workspaceId: string) {
  await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.VIEWER);
  return prisma.savedFilter.findMany({
    where: { userId, workspaceId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createSavedFilter(
  userId: string,
  input: { workspaceId: string; name: string; filterConfig: Record<string, unknown> }
) {
  await assertWorkspaceAccess(userId, input.workspaceId, WorkspaceRole.VIEWER);
  return prisma.savedFilter.create({
    data: {
      userId,
      workspaceId: input.workspaceId,
      name: input.name,
      filterConfig: input.filterConfig as Prisma.InputJsonValue,
    },
  });
}

export async function updateSavedFilter(
  userId: string,
  id: string,
  input: { name?: string; filterConfig?: Record<string, unknown> }
) {
  const existing = await prisma.savedFilter.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError('Saved filter not found', 404, 'NOT_FOUND');
  }
  return prisma.savedFilter.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.filterConfig !== undefined
        ? { filterConfig: input.filterConfig as Prisma.InputJsonValue }
        : {}),
    },
  });
}

export async function deleteSavedFilter(userId: string, id: string) {
  const existing = await prisma.savedFilter.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError('Saved filter not found', 404, 'NOT_FOUND');
  }
  await prisma.savedFilter.delete({ where: { id } });
}
