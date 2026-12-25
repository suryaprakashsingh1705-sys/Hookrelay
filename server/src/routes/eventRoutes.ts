import { Router } from 'express';
import * as eventController from '../controllers/eventController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { listEventsQuerySchema } from '../validators/eventValidator.js';

const router = Router();

router.use(requireAuth);
router.get('/', validate(listEventsQuerySchema, 'query'), eventController.listEvents);
router.get('/:id', eventController.getEvent);
router.get('/:id/attempts', eventController.getEventAttempts);
router.post('/:id/replay', eventController.replayEvent);

export default router;
