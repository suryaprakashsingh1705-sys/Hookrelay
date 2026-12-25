import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { validate } from '../middleware/validateMiddleware.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  loginSchema,
  registerSchema,
  updatePasswordSchema,
} from '../validators/authValidator.js';

const router = Router();

router.use(authLimiter);

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);
router.patch('/password', requireAuth, validate(updatePasswordSchema), authController.updatePassword);

router.get('/google/status', authController.googleConfigStatus);
router.get('/google', authController.googleAuthStart);
router.get('/google/callback', authController.googleAuthCallback);
router.post('/link/google', requireAuth, authController.googleLinkStart);
router.delete('/link/google', requireAuth, authController.unlinkGoogle);

export default router;
