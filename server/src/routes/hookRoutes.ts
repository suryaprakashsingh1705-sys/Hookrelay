import { Router } from 'express';
import * as eventController from '../controllers/eventController.js';

const router = Router();

router.all('/:token', eventController.receiveWebhook);

export default router;
