import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { clearAuthCookies } from '../utils/cookies.js';
import * as authService from '../services/authService.js';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getUserProfile(req.user!.id);
  res.status(200).json({ success: true, data: user });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.updateUserProfile(req.user!.id, req.body);
  res.status(200).json({ success: true, data: user });
});

export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('Image file is required', 400, 'VALIDATION_ERROR');
  }
  const user = await authService.updateUserAvatar(req.user!.id, req.file);
  res.status(200).json({ success: true, data: user });
});

export const removeAvatar = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.removeUserAvatar(req.user!.id);
  res.status(200).json({ success: true, data: user });
});

export const getPreferences = asyncHandler(async (req: Request, res: Response) => {
  const prefs = await authService.getUserPreferences(req.user!.id);
  res.status(200).json({ success: true, data: prefs });
});

export const updatePreferences = asyncHandler(async (req: Request, res: Response) => {
  const prefs = await authService.updateUserPreferences(req.user!.id, req.body);
  res.status(200).json({ success: true, data: prefs });
});

export const completeOnboarding = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.completeOnboarding(req.user!.id);
  res.status(200).json({ success: true, data: user });
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  await authService.deleteUserAccount(req.user!.id, req.body.password);
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: 'Account deleted successfully' });
});
