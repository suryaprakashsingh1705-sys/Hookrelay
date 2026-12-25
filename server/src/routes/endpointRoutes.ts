import { Router } from 'express';
import * as endpointController from '../controllers/endpointController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createEndpointSchema, updateEndpointSchema } from '../validators/endpointValidator.js';

const router = Router();

router.use(requireAuth);
router.get('/', endpointController.listEndpoints);
router.post('/', validate(createEndpointSchema), endpointController.createEndpoint);
router.get('/:id', endpointController.getEndpoint);
router.put('/:id', validate(updateEndpointSchema), endpointController.updateEndpoint);
router.delete('/:id', endpointController.deleteEndpoint);

export default router;
