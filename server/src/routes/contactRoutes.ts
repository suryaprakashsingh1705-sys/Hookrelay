import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validateMiddleware.js';
import { contactLimiter } from '../middleware/rateLimitMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import * as supportService from '../services/supportService.js';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  contactNumber: z.string().trim().max(32).optional().or(z.literal('')),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(4000),
  website: z.string().optional(), // honeypot field for spam protection
});

const router = Router();

router.post(
  '/',
  contactLimiter,
  validate(contactSchema),
  asyncHandler(async (req: Request, res: Response) => {
    if (req.body.website && String(req.body.website).trim().length > 0) {
      throw new AppError('Spam submission rejected', 400, 'SPAM_DETECTED');
    }

    const submission = await supportService.createContactSubmission({
      name: req.body.name,
      email: req.body.email,
      contactNumber: req.body.contactNumber,
      subject: req.body.subject,
      message: req.body.message,
    });

    res.status(201).json({
      success: true,
      data: {
        id: submission.id,
        createdAt: submission.createdAt,
      },
      message: 'Your message has been received. Our team will review it shortly.',
    });
  })
);

export default router;
