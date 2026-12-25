import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as analyticsService from '../services/analyticsService.js';

function parseFilters(req: Request) {
  return {
    workspaceId: typeof req.query.workspaceId === 'string' ? req.query.workspaceId : undefined,
    projectId: typeof req.query.projectId === 'string' ? req.query.projectId : undefined,
    startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
    endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
  };
}

export const getAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const data = await analyticsService.getAnalytics(req.user!.id, parseFilters(req));
  res.status(200).json({ success: true, data });
});

export const getOverview = asyncHandler(async (req: Request, res: Response) => {
  const data = await analyticsService.getAnalytics(req.user!.id, parseFilters(req));
  res.status(200).json({ success: true, data: data.summary });
});

export const getEventsTrend = asyncHandler(async (req: Request, res: Response) => {
  const data = await analyticsService.getAnalytics(req.user!.id, parseFilters(req));
  res.status(200).json({
    success: true,
    data: {
      eventsOverTime: data.eventsOverTime,
      eventsByMethod: data.eventsByMethod,
      eventsByEndpoint: data.eventsByEndpoint,
    },
  });
});

export const getProjectsBreakdown = asyncHandler(async (req: Request, res: Response) => {
  const data = await analyticsService.getAnalytics(req.user!.id, parseFilters(req));
  res.status(200).json({ success: true, data: data.projectDistribution });
});

export const exportAnalyticsCsv = asyncHandler(async (req: Request, res: Response) => {
  const csv = await analyticsService.exportEventsCsv(req.user!.id, parseFilters(req));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="hookrelay-events.csv"');
  res.status(200).send(csv);
});
