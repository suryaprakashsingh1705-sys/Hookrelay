import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as endpointService from '../services/endpointService.js';

export const listEndpoints = asyncHandler(async (req: Request, res: Response) => {
  const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
  const workspaceId = typeof req.query.workspaceId === 'string' ? req.query.workspaceId : undefined;
  const endpoints = await endpointService.listEndpoints(req.user!.id, { projectId, workspaceId });
  res.status(200).json({ success: true, data: endpoints });
});

export const createEndpoint = asyncHandler(async (req: Request, res: Response) => {
  const endpoint = await endpointService.createEndpoint(req.user!.id, req.body);
  res.status(201).json({ success: true, data: endpoint });
});

export const getEndpoint = asyncHandler(async (req: Request, res: Response) => {
  const endpoint = await endpointService.getEndpointById(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: endpoint });
});

export const updateEndpoint = asyncHandler(async (req: Request, res: Response) => {
  const endpoint = await endpointService.updateEndpoint(req.user!.id, String(req.params.id), req.body);
  res.status(200).json({ success: true, data: endpoint });
});

export const deleteEndpoint = asyncHandler(async (req: Request, res: Response) => {
  await endpointService.deleteEndpoint(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Endpoint deleted' });
});
