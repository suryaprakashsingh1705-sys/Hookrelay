import { Router } from 'express';
import * as workspaceController from '../controllers/workspaceController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from '../validators/workspaceValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/', workspaceController.listWorkspaces);
router.post('/', validate(createWorkspaceSchema), workspaceController.createWorkspace);
router.get('/invitations/pending', workspaceController.listMyInvitations);
router.post('/invitations/:invitationId/respond', workspaceController.respondInvitation);

router.get('/:id', workspaceController.getWorkspace);
router.put('/:id', validate(updateWorkspaceSchema), workspaceController.updateWorkspace);
router.delete('/:id', workspaceController.deleteWorkspace);

router.get('/:id/members', workspaceController.listMembers);
router.post('/:id/members', validate(inviteMemberSchema), workspaceController.inviteMember);
router.put(
  '/:id/members/:memberId',
  validate(updateMemberRoleSchema),
  workspaceController.updateMemberRole
);
router.delete('/:id/members/:memberId', workspaceController.removeMember);

router.get('/:id/invitations', workspaceController.listInvitations);
router.delete('/:id/invitations/:invitationId', workspaceController.revokeInvitation);

export default router;
