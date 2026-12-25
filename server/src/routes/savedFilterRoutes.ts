import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import * as savedFilterService from '../services/savedFilterService.js';

const createFilterSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  filterConfig: z.record(z.unknown()),
});

const updateFilterSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  filterConfig: z.record(z.unknown()).optional(),
});

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const workspaceId = typeof req.query.workspaceId === 'string' ? req.query.workspaceId : '';
    if (!workspaceId) {
      throw new AppError('workspaceId query parameter is required', 400, 'VALIDATION_ERROR');
    }
    const filters = await savedFilterService.listSavedFilters(req.user!.id, workspaceId);
    res.status(200).json({ success: true, data: filters });
  })
);

router.post(
  '/',
  validate(createFilterSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const filter = await savedFilterService.createSavedFilter(req.user!.id, req.body);
    res.status(201).json({ success: true, data: filter });
  })
);

router.patch(
  '/:id',
  validate(updateFilterSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const filter = await savedFilterService.updateSavedFilter(
      req.user!.id,
      String(req.params.id),
      req.body
    );
    res.status(200).json({ success: true, data: filter });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    await savedFilterService.deleteSavedFilter(req.user!.id, String(req.params.id));
    res.status(200).json({ success: true, message: 'Saved filter deleted' });
  })
);

export default router;
