import {
  AppRole,
  ContactStatus,
  NotificationType,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { emitRealtime } from '../sockets/socketServer.js';

export async function createContactSubmission(input: {
  name: string;
  email: string;
  contactNumber?: string;
  subject: string;
  message: string;
}) {
  return prisma.contactSubmission.create({
    data: {
      name: input.name,
      email: input.email,
      contactNumber: input.contactNumber || null,
      subject: input.subject,
      message: input.message,
    },
  });
}

export async function createTicket(
  userId: string,
  input: {
    subject: string;
    description: string;
    category?: TicketCategory;
    priority?: TicketPriority;
  }
) {
  return prisma.supportTicket.create({
    data: {
      userId,
      subject: input.subject,
      description: input.description,
      category: input.category ?? TicketCategory.OTHER,
      priority: input.priority ?? TicketPriority.MEDIUM,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function listUserTickets(userId: string) {
  return prisma.supportTicket.findMany({
    where: { userId },
    include: {
      _count: { select: { messages: true } },
      assignedTo: { select: { id: true, name: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getTicketById(userId: string, appRole: AppRole, ticketId: string) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
      messages: {
        include: {
          sender: { select: { id: true, name: true, appRole: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!ticket) {
    throw new AppError('Support ticket not found', 404, 'NOT_FOUND');
  }

  if (ticket.userId !== userId && appRole !== AppRole.SUPPORT_ADMIN) {
    throw new AppError('Access denied to this support ticket', 403, 'FORBIDDEN');
  }

  return ticket;
}

export async function addTicketMessage(
  userId: string,
  appRole: AppRole,
  ticketId: string,
  message: string
) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    throw new AppError('Support ticket not found', 404, 'NOT_FOUND');
  }

  if (ticket.userId !== userId && appRole !== AppRole.SUPPORT_ADMIN) {
    throw new AppError('Access denied to this support ticket', 403, 'FORBIDDEN');
  }

  const created = await prisma.supportMessage.create({
    data: {
      ticketId,
      senderId: userId,
      message,
    },
    include: {
      sender: { select: { id: true, name: true, appRole: true } },
    },
  });

  await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      updatedAt: new Date(),
      ...(appRole === AppRole.SUPPORT_ADMIN && ticket.status === TicketStatus.OPEN
        ? { status: TicketStatus.IN_PROGRESS }
        : {}),
    },
  });

  if (appRole === AppRole.SUPPORT_ADMIN && ticket.userId !== userId) {
    const notif = await prisma.notification.create({
      data: {
        userId: ticket.userId,
        type: NotificationType.SUPPORT_TICKET_REPLY,
        linkUrl: `/tickets`,
        message: `Support replied to your ticket "${ticket.subject}".`,
      },
    });
    await emitRealtime(`user:${ticket.userId}`, 'notification:new', notif);
  }

  return created;
}

export async function updateTicketStatus(
  userId: string,
  appRole: AppRole,
  ticketId: string,
  status: TicketStatus
) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    throw new AppError('Support ticket not found', 404, 'NOT_FOUND');
  }

  if (appRole !== AppRole.SUPPORT_ADMIN) {
    if (ticket.userId !== userId || status !== TicketStatus.CLOSED) {
      throw new AppError(
        'Only support administrators can set this ticket status',
        403,
        'FORBIDDEN'
      );
    }
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: { status },
  });

  if (appRole === AppRole.SUPPORT_ADMIN && ticket.userId !== userId) {
    const notif = await prisma.notification.create({
      data: {
        userId: ticket.userId,
        type: NotificationType.SUPPORT_TICKET_STATUS,
        linkUrl: `/tickets`,
        message: `Your support ticket "${ticket.subject}" is now ${status}.`,
      },
    });
    await emitRealtime(`user:${ticket.userId}`, 'notification:new', notif);
  }

  return updated;
}

export async function listAllTicketsAdmin() {
  return prisma.supportTicket.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function assignTicketAdmin(ticketId: string, assignedToId: string | null) {
  return prisma.supportTicket.update({
    where: { id: ticketId },
    data: { assignedToId },
  });
}

export async function listContactSubmissionsAdmin() {
  return prisma.contactSubmission.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateContactStatusAdmin(id: string, status: ContactStatus) {
  return prisma.contactSubmission.update({
    where: { id },
    data: { status },
  });
}
