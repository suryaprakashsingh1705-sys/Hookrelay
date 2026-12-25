import { z } from 'zod';
import { EventStatus } from '../generated/prisma/client.js';

export const listEventsQuerySchema = z.object({
  workspaceId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  endpointId: z.string().uuid().optional(),
  status: z.nativeEnum(EventStatus).optional(),
  httpMethod: z.string().trim().toUpperCase().optional(),
  search: z.string().trim().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(['receivedAt', 'status', 'httpMethod']).optional().default('receivedAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
