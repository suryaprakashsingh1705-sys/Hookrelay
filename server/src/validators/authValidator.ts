import { z } from 'zod';

const optionalTrimmed = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal('')).nullable();

const optionalUrl = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .max(300)
  .optional()
  .or(z.literal(''))
  .nullable();

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, underscores, and hyphens')
    .toLowerCase()
    .optional(),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, underscores, and hyphens')
    .toLowerCase()
    .optional()
    .nullable(),
  email: z.string().trim().email('Invalid email address').toLowerCase().optional(),
  contactNumber: optionalTrimmed(32),
  city: optionalTrimmed(80),
  state: optionalTrimmed(80),
  country: optionalTrimmed(80),
  bio: optionalTrimmed(500),
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128).optional(),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const updatePreferencesSchema = z.object({
  theme: z.enum(['LIGHT', 'DARK', 'SYSTEM']).optional(),
  notificationPreferences: z
    .object({
      deliveryFailed: z.boolean().optional(),
      deliveryRecovered: z.boolean().optional(),
      workspaceInvitation: z.boolean().optional(),
      supportUpdates: z.boolean().optional(),
    })
    .optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().optional(),
  confirmText: z.literal('DELETE', {
    errorMap: () => ({ message: 'Type DELETE to confirm account deletion' }),
  }),
});
