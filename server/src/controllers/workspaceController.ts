import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as workspaceService from '../services/workspaceService.js';

export const listWorkspaces = asyncHandler(async (req: Request, res: Response) => {
  const workspaces = await workspaceService.listUserWorkspaces(req.user!.id);
  res.status(200).json({ success: true, data: workspaces });
});

export const createWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const workspace = await workspaceService.createWorkspace(req.user!.id, req.body.name);
  res.status(201).json({ success: true, data: workspace });
});

export const getWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const workspace = await workspaceService.getWorkspaceDetails(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: workspace });
});

export const updateWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const workspace = await workspaceService.updateWorkspace(req.user!.id, String(req.params.id), req.body.name);
  res.status(200).json({ success: true, data: workspace });
});

export const deleteWorkspace = asyncHandler(async (req: Request, res: Response) => {
  await workspaceService.deleteWorkspace(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Workspace deleted' });
});

export const listMembers = asyncHandler(async (req: Request, res: Response) => {
  const data = await workspaceService.listWorkspaceMembers(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data });
});

export const listInvitations = asyncHandler(async (req: Request, res: Response) => {
  const invitations = await workspaceService.listWorkspaceInvitations(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, data: invitations });
});

export const revokeInvitation = asyncHandler(async (req: Request, res: Response) => {
  const invitation = await workspaceService.revokeWorkspaceInvitation(
    req.user!.id,
    String(req.params.id),
    String(req.params.invitationId)
  );
  res.status(200).json({ success: true, data: invitation });
});

export const inviteMember = asyncHandler(async (req: Request, res: Response) => {
  const invitation = await workspaceService.inviteWorkspaceMember(
    req.user!.id,
    String(req.params.id),
    req.body.email,
    req.body.role
  );
  res.status(201).json({ success: true, data: invitation });
});

export const updateMemberRole = asyncHandler(async (req: Request, res: Response) => {
  const member = await workspaceService.updateWorkspaceMemberRole(
    req.user!.id,
    String(req.params.id),
    String(req.params.memberId),
    req.body.role
  );
  res.status(200).json({ success: true, data: member });
});

export const removeMember = asyncHandler(async (req: Request, res: Response) => {
  await workspaceService.removeWorkspaceMember(req.user!.id, String(req.params.id), String(req.params.memberId));
  res.status(200).json({ success: true, message: 'Member removed' });
});

export const listMyInvitations = asyncHandler(async (req: Request, res: Response) => {
  const invitations = await workspaceService.listMyInvitations(req.user!.email);
  res.status(200).json({ success: true, data: invitations });
});

export const respondInvitation = asyncHandler(async (req: Request, res: Response) => {
  const accept = req.body.accept === true;
  const result = await workspaceService.respondToInvitation(
    req.user!.id,
    req.user!.email,
    String(req.params.invitationId),
    accept
  );
  res.status(200).json({ success: true, data: result });
});
