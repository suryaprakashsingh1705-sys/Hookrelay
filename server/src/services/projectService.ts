import {
  NotificationType,
  Prisma,
  ProjectCategory,
  ProjectStatus,
  WorkspaceRole,
} from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';
import { logActivity } from './activityService.js';
import { deleteUploadedAssetByUrl, recordUploadedAsset } from './storageService.js';
import { emitRealtime } from '../sockets/socketServer.js';

export interface ListProjectsFilters {
  workspaceId?: string;
  status?: ProjectStatus | 'ALL';
  category?: ProjectCategory;
  search?: string;
  favoritesOnly?: boolean;
  sortBy?: 'createdAt' | 'updatedAt' | 'name';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export async function listProjects(userId: string, filters: ListProjectsFilters = {}) {
  if (filters.workspaceId) {
    await assertWorkspaceAccess(userId, filters.workspaceId, WorkspaceRole.VIEWER);
  }

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  const where: Prisma.ProjectWhereInput = {
    workspaceId: filters.workspaceId ? filters.workspaceId : { in: allowedWorkspaceIds },
    ...(filters.status && filters.status !== 'ALL'
      ? { status: filters.status }
      : !filters.status
      ? { status: ProjectStatus.ACTIVE }
      : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(filters.favoritesOnly
      ? {
          favorites: {
            some: { userId },
          },
        }
      : {}),
  };

  const sortBy = filters.sortBy ?? 'createdAt';
  const sortOrder = filters.sortOrder ?? 'desc';
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(Math.max(1, filters.limit ?? 50), 100);
  const skip = (page - 1) * limit;

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      include: {
        workspace: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        favorites: { where: { userId }, select: { id: true } },
        _count: { select: { endpoints: true } },
        endpoints: {
          select: {
            id: true,
            _count: { select: { events: true } },
            events: {
              take: 1,
              orderBy: { receivedAt: 'desc' },
              select: { receivedAt: true },
            },
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
    prisma.project.count({ where }),
  ]);

  const items = projects.map((p) => {
    const eventCount = p.endpoints.reduce((acc, ep) => acc + ep._count.events, 0);
    const latestDates = p.endpoints
      .map((ep) => ep.events[0]?.receivedAt)
      .filter((d): d is Date => Boolean(d));
    const lastActivityAt =
      latestDates.length > 0
        ? new Date(Math.max(...latestDates.map((d) => d.getTime()))).toISOString()
        : null;

    const { endpoints: _endpoints, _count, favorites, ...rest } = p;
    return {
      ...rest,
      isFavorite: favorites.length > 0,
      endpointCount: _count.endpoints,
      eventCount,
      lastActivityAt,
    };
  });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createProject(
  userId: string,
  input: {
    workspaceId: string;
    name: string;
    description?: string;
    category?: ProjectCategory;
  }
) {
  await assertWorkspaceAccess(userId, input.workspaceId, WorkspaceRole.DEVELOPER);

  const project = await prisma.project.create({
    data: {
      workspaceId: input.workspaceId,
      createdById: userId,
      name: input.name,
      description: input.description,
      category: input.category ?? ProjectCategory.OTHER,
    },
    include: {
      workspace: { select: { id: true, name: true } },
    },
  });

  await logActivity({
    workspaceId: project.workspaceId,
    userId,
    projectId: project.id,
    action: 'PROJECT_CREATED',
    entityType: 'PROJECT',
    entityId: project.id,
    metadata: { name: project.name, category: project.category },
  });

  await prisma.notification
    .create({
      data: {
        userId,
        type: NotificationType.PROJECT_CREATED,
        linkUrl: `/projects/${project.id}`,
        message: `Project "${project.name}" was created.`,
      },
    })
    .catch(() => {});

  await emitRealtime(`workspace:${project.workspaceId}`, 'project:updated', {
    projectId: project.id,
    action: 'created',
  });

  return {
    ...project,
    isFavorite: false,
    endpointCount: 0,
    eventCount: 0,
  };
}

export async function getProjectById(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      workspace: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      favorites: { where: { userId }, select: { id: true } },
      endpoints: {
        include: {
          _count: { select: { events: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!project) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, project.workspaceId, WorkspaceRole.VIEWER);

  await prisma.recentProject
    .upsert({
      where: { userId_projectId: { userId, projectId } },
      create: { userId, projectId, lastViewedAt: new Date() },
      update: { lastViewedAt: new Date() },
    })
    .catch(() => {});

  const { favorites, ...rest } = project;
  return {
    ...rest,
    isFavorite: favorites.length > 0,
  };
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: { name?: string; description?: string | null; category?: ProjectCategory }
) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.DEVELOPER);

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
    },
  });

  await logActivity({
    workspaceId: existing.workspaceId,
    userId,
    projectId: existing.id,
    action: 'PROJECT_UPDATED',
    entityType: 'PROJECT',
    entityId: existing.id,
    metadata: { name: updated.name },
  });

  await emitRealtime(`workspace:${existing.workspaceId}`, 'project:updated', {
    projectId: existing.id,
    action: 'updated',
  });

  return updated;
}

export async function archiveProject(userId: string, projectId: string) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.ADMIN);

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      status: ProjectStatus.ARCHIVED,
      archivedAt: new Date(),
    },
  });

  await logActivity({
    workspaceId: existing.workspaceId,
    userId,
    projectId: existing.id,
    action: 'PROJECT_ARCHIVED',
    entityType: 'PROJECT',
    entityId: existing.id,
    metadata: { name: existing.name },
  });

  return updated;
}

export async function restoreProject(userId: string, projectId: string) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.ADMIN);

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      status: ProjectStatus.ACTIVE,
      archivedAt: null,
    },
  });

  await logActivity({
    workspaceId: existing.workspaceId,
    userId,
    projectId: existing.id,
    action: 'PROJECT_RESTORED',
    entityType: 'PROJECT',
    entityId: existing.id,
    metadata: { name: existing.name },
  });

  return updated;
}

export async function uploadProjectImage(
  userId: string,
  projectId: string,
  file: { filename: string; mimetype: string; size: number }
) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.DEVELOPER);

  if (existing.imageUrl) {
    await deleteUploadedAssetByUrl(existing.imageUrl);
  }

  const asset = await recordUploadedAsset({
    ownerId: userId,
    filename: file.filename,
    mimeType: file.mimetype,
    sizeBytes: file.size,
  });

  return prisma.project.update({
    where: { id: projectId },
    data: { imageUrl: asset.publicUrl },
  });
}

export async function removeProjectImage(userId: string, projectId: string) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.DEVELOPER);

  if (existing.imageUrl) {
    await deleteUploadedAssetByUrl(existing.imageUrl);
  }

  return prisma.project.update({
    where: { id: projectId },
    data: { imageUrl: null },
  });
}

export async function deleteProject(userId: string, projectId: string) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }

  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.ADMIN);

  if (existing.imageUrl) {
    await deleteUploadedAssetByUrl(existing.imageUrl);
  }

  await prisma.project.delete({ where: { id: projectId } });

  await logActivity({
    workspaceId: existing.workspaceId,
    userId,
    action: 'PROJECT_DELETED',
    entityType: 'PROJECT',
    entityId: existing.id,
    metadata: { name: existing.name },
  });
}

export async function favoriteProject(userId: string, projectId: string) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new AppError('Project not found', 404, 'NOT_FOUND');
  }
  await assertWorkspaceAccess(userId, existing.workspaceId, WorkspaceRole.VIEWER);

  await prisma.projectFavorite.upsert({
    where: { userId_projectId: { userId, projectId } },
    create: { userId, projectId },
    update: {},
  });
}

export async function unfavoriteProject(userId: string, projectId: string) {
  await prisma.projectFavorite.deleteMany({
    where: { userId, projectId },
  });
}

export async function listRecentProjects(userId: string, workspaceId?: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  const allowedWorkspaceIds = memberships.map((m) => m.workspaceId);

  return prisma.recentProject.findMany({
    where: {
      userId,
      project: {
        workspaceId: workspaceId ? workspaceId : { in: allowedWorkspaceIds },
        status: ProjectStatus.ACTIVE,
      },
    },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          category: true,
          imageUrl: true,
          workspaceId: true,
        },
      },
    },
    orderBy: { lastViewedAt: 'desc' },
    take: 6,
  });
}
