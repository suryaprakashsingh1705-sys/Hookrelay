import { Router } from 'express';
import * as projectController from '../controllers/projectController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { imageUpload } from '../config/storage.js';
import { createProjectSchema, updateProjectSchema } from '../validators/projectValidator.js';

const router = Router();

router.use(requireAuth);
router.get('/', projectController.listProjects);
router.get('/recent', projectController.listRecentProjects);
router.post('/', validate(createProjectSchema), projectController.createProject);
router.get('/:id', projectController.getProject);
router.put('/:id', validate(updateProjectSchema), projectController.updateProject);
router.patch('/:id', validate(updateProjectSchema), projectController.updateProject);
router.delete('/:id', projectController.deleteProject);
router.post('/:id/archive', projectController.archiveProject);
router.post('/:id/restore', projectController.restoreProject);
router.post('/:id/image', imageUpload.single('image'), projectController.uploadProjectImage);
router.delete('/:id/image', projectController.removeProjectImage);
router.post('/:id/favorite', projectController.favoriteProject);
router.delete('/:id/favorite', projectController.unfavoriteProject);

export default router;
