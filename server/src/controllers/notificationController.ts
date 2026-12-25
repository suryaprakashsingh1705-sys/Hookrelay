import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as notificationService from '../services/notificationService.js';

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const data = await notificationService.listNotifications(req.user!.id);
  res.status(200).json({ success: true, data });
});

export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  const notification = await notificationService.markNotificationRead(
    req.user!.id,
    String(req.params.id)
  );
  res.status(200).json({ success: true, data: notification });
});

export const markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.markAllNotificationsRead(req.user!.id);
  res.status(200).json({ success: true, message: 'All notifications marked as read' });
});

export const deleteNotification = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.deleteNotification(req.user!.id, String(req.params.id));
  res.status(200).json({ success: true, message: 'Notification deleted' });
});
