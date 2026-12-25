import { z } from 'zod';

export const projectCategoryEnum = z.enum([
  'ECOMMERCE',
  'PAYMENT',
  'AUTHENTICATION',
  'API_INTEGRATION',
  'SAAS',
  'AUTOMATION',
  'OTHER',
]);

export const createProjectSchema = z.object({
  workspaceId: z.string().uuid('Valid workspaceId is required'),
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100),
  description: z.string().trim().max(500).optional(),
  category: projectCategoryEnum.optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  category: projectCategoryEnum.optional(),
});
