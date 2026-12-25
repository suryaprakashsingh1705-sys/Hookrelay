import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as activityService from '../services/activityService.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const workspaceId = typeof req.query.workspaceId === 'string' ? req.query.workspaceId : undefined;
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const items = await activityService.listActivity(req.user!.id, {
      workspaceId,
      projectId,
      limit,
    });
    res.status(200).json({ success: true, data: items });
  })
);

export default router;
