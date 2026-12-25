import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { imageUpload } from '../config/storage.js';
import {
  deleteAccountSchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from '../validators/authValidator.js';

const router = Router();

router.use(requireAuth);

// Canonical /me endpoints
router.get('/me', userController.getProfile);
router.patch('/me', validate(updateProfileSchema), userController.updateProfile);
router.delete('/me', validate(deleteAccountSchema), userController.deleteAccount);
router.post('/me/avatar', imageUpload.single('image'), userController.uploadAvatar);
router.delete('/me/avatar', userController.removeAvatar);
router.get('/me/preferences', userController.getPreferences);
router.patch('/me/preferences', validate(updatePreferencesSchema), userController.updatePreferences);
router.post('/me/onboarding/complete', userController.completeOnboarding);

// Backward-compatible aliases
router.get('/profile', userController.getProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);

export default router;
