import { Request, Response } from 'express';
import { ProjectCategory, ProjectStatus } from '../generated/prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import * as projectService from '../services/projectService.js';

export const listProjects = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as Record<string, string | undefined>;
  const result = await projectService.listProjects(req.user!.id, {
    workspaceId: q.workspaceId,
    status: (q.status as ProjectStatus | 'ALL') || undefined,
    category: q.category as ProjectCategory | undefined,
    search: q.search,
    favoritesOnly: q.favoritesOnly === 'true',
    sortBy: (q.sortBy as 'createdAt' | 'updatedAt' | 'name') || undefined,
    sortOrder: (q.sortOrder as 'asc' | 'desc') || undefined,
    page: q.page ? Number(q.page) : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
  });
  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const listRecentProjects = asyncHandler(async (req: Request, res: Response) => {
  const workspaceId = typeof req.query.workspaceId === 'string' ? req.query.workspaceId : undefined;
  const recent = await projectService.listRecentProjects(req.user!.id, workspaceId);
  res.status(200).json({ success: true, data: recent });
});

export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.createProject(req.user!.id, req.body);
  res.status(201).json({ success: true, data: project });
});

export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.getProjectById(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: project });
});

export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.updateProject(req.user!.id, String(req.params.id), req.body);
  res.status(200).json({ success: true, data: project });
});

export const archiveProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.archiveProject(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: project });
});

export const restoreProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.restoreProject(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: project });
});

export const uploadProjectImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('Image file is required', 400, 'VALIDATION_ERROR');
  }
  const project = await projectService.uploadProjectImage(
    req.user!.id,
    String(req.params.id),
    req.file
  );
  res.status(200).json({ success: true, data: project });
});

export const removeProjectImage = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.removeProjectImage(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: project });
});

export const deleteProject = asyncHandler(async (req: Request, res: Response) => {
  await projectService.deleteProject(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Project deleted' });
});

export const favoriteProject = asyncHandler(async (req: Request, res: Response) => {
  await projectService.favoriteProject(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Project favorited' });
});

export const unfavoriteProject = asyncHandler(async (req: Request, res: Response) => {
  await projectService.unfavoriteProject(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Project unfavorited' });
});
