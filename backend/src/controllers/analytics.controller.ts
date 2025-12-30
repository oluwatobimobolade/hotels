import { Request, Response } from 'express';
import { analyticsService } from '../services';
import { asyncHandler } from '../middleware';
import type { ApiResponse } from '../types';

/**
 * POST /api/v1/analytics/occupancy
 * Get occupancy metrics for a date range
 *
 * Example Request:
 * POST /api/v1/analytics/occupancy
 * {
 *   "startDate": "2025-12-01",
 *   "endDate": "2025-12-31"
 * }
 *
 * Example Response:
 * {
 *   "success": true,
 *   "data": [
 *     {
 *       "date": "2025-12-01",
 *       "totalRooms": 20,
 *       "occupiedRooms": 15,
 *       "occupancyRate": 75.00,
 *       "adr": 185.50,
 *       "revpar": 139.12,
 *       "revenue": 2782.50
 *     }
 *   ]
 * }
 */
export const getOccupancyMetrics = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { startDate, endDate } = req.body;

    const metrics = await analyticsService.getOccupancyMetrics(
        hotelId,
        new Date(startDate),
        new Date(endDate)
    );

    const response: ApiResponse = {
        success: true,
        data: metrics,
    };

    res.json(response);
});

/**
 * POST /api/v1/analytics/occupancy/summary
 * Get aggregate occupancy summary
 */
export const getOccupancySummary = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { startDate, endDate } = req.body;

    const summary = await analyticsService.getOccupancySummary(
        hotelId,
        new Date(startDate),
        new Date(endDate)
    );

    const response: ApiResponse = {
        success: true,
        data: summary,
    };

    res.json(response);
});

/**
 * POST /api/v1/analytics/housekeeping
 * Get housekeeping metrics
 */
export const getHousekeepingMetrics = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { startDate, endDate } = req.body;

    const metrics = await analyticsService.getHousekeepingMetrics(
        hotelId,
        new Date(startDate),
        new Date(endDate)
    );

    const response: ApiResponse = {
        success: true,
        data: metrics,
    };

    res.json(response);
});
