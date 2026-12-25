import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', analyticsController.getAnalytics);
router.get('/overview', analyticsController.getOverview);
router.get('/events', analyticsController.getEventsTrend);
router.get('/projects', analyticsController.getProjectsBreakdown);
router.get('/export', analyticsController.exportAnalyticsCsv);

export default router;
