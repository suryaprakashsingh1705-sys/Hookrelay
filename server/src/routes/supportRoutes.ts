import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { ContactStatus, TicketCategory, TicketPriority, TicketStatus } from '../generated/prisma/client.js';
import { env } from '../config/env.js';
import { requireAuth, requireSupportAdmin } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as supportService from '../services/supportService.js';

const createTicketSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
  category: z.nativeEnum(TicketCategory).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
});

const addMessageSchema = z.object({
  message: z.string().trim().min(1).max(4000),
});

const updateStatusSchema = z.object({
  status: z.nativeEnum(TicketStatus),
});

const assignSchema = z.object({
  assignedToId: z.string().uuid().nullable(),
});

const contactStatusSchema = z.object({
  status: z.nativeEnum(ContactStatus),
});

const router = Router();

router.get('/public-info', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      supportEmail: env.supportEmail || null,
      supportPhone: env.supportPhone || null,
      supportAvailability: env.supportAvailability || null,
      ticketsAvailable24x7: true,
    },
  });
});

router.use(requireAuth);

router.post(
  '/tickets',
  validate(createTicketSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await supportService.createTicket(req.user!.id, req.body);
    res.status(201).json({ success: true, data: ticket });
  })
);

router.get(
  '/tickets',
  asyncHandler(async (req: Request, res: Response) => {
    const tickets = await supportService.listUserTickets(req.user!.id);
    res.status(200).json({ success: true, data: tickets });
  })
);

router.get(
  '/tickets/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await supportService.getTicketById(
      req.user!.id,
      req.user!.appRole,
      String(req.params.id)
    );
    res.status(200).json({ success: true, data: ticket });
  })
);

router.post(
  '/tickets/:id/messages',
  validate(addMessageSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const message = await supportService.addTicketMessage(
      req.user!.id,
      req.user!.appRole,
      String(req.params.id),
      req.body.message
    );
    res.status(201).json({ success: true, data: message });
  })
);

router.patch(
  '/tickets/:id/status',
  validate(updateStatusSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await supportService.updateTicketStatus(
      req.user!.id,
      req.user!.appRole,
      String(req.params.id),
      req.body.status
    );
    res.status(200).json({ success: true, data: ticket });
  })
);

// Support Administrator routes
router.get(
  '/admin/tickets',
  requireSupportAdmin,
  asyncHandler(async (_req: Request, res: Response) => {
    const tickets = await supportService.listAllTicketsAdmin();
    res.status(200).json({ success: true, data: tickets });
  })
);

router.patch(
  '/admin/tickets/:id/assign',
  requireSupportAdmin,
  validate(assignSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await supportService.assignTicketAdmin(
      String(req.params.id),
      req.body.assignedToId
    );
    res.status(200).json({ success: true, data: ticket });
  })
);

router.get(
  '/admin/contacts',
  requireSupportAdmin,
  asyncHandler(async (_req: Request, res: Response) => {
    const contacts = await supportService.listContactSubmissionsAdmin();
    res.status(200).json({ success: true, data: contacts });
  })
);

router.patch(
  '/admin/contacts/:id/status',
  requireSupportAdmin,
  validate(contactStatusSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const contact = await supportService.updateContactStatusAdmin(
      String(req.params.id),
      req.body.status
    );
    res.status(200).json({ success: true, data: contact });
  })
);

export default router;
