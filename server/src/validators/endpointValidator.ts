import { z } from 'zod';

export const createEndpointSchema = z.object({
  projectId: z.string().uuid('Valid projectId is required'),
  name: z.string().trim().min(2, 'Endpoint name must be at least 2 characters').max(100),
  destinationUrl: z.string().url('Destination URL must be a valid HTTP/HTTPS URL'),
  isActive: z.boolean().optional().default(true),
  maxRetries: z.number().int().min(0).max(10).optional().default(3),
  retryDelay: z.number().int().min(1000).max(300000).optional().default(5000),
  timeout: z.number().int().min(1000).max(60000).optional().default(10000),
});

export const updateEndpointSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  destinationUrl: z.string().url('Destination URL must be a valid HTTP/HTTPS URL').optional(),
  isActive: z.boolean().optional(),
  maxRetries: z.number().int().min(0).max(10).optional(),
  retryDelay: z.number().int().min(1000).max(300000).optional(),
  timeout: z.number().int().min(1000).max(60000).optional(),
});
