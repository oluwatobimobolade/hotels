import { Request, Response } from 'express';
import { inventoryService } from '../services';
import { asyncHandler } from '../middleware';
import type { ApiResponse } from '../types';

/**
 * GET /api/v1/inventory
 * List inventory items
 */
export const listItems = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { category, lowStock, search, page = '1', pageSize = '20' } = req.query;

    const { items, total } = await inventoryService.listItems(hotelId, {
        category: category as string | undefined,
        lowStock: lowStock === 'true',
        search: search as string | undefined,
        page: parseInt(page as string, 10),
        pageSize: parseInt(pageSize as string, 10),
    });

    const response: ApiResponse = {
        success: true,
        data: items,
        meta: {
            page: parseInt(page as string, 10),
            pageSize: parseInt(pageSize as string, 10),
            total,
            totalPages: Math.ceil(total / parseInt(pageSize as string, 10)),
        },
    };

    res.json(response);
});

/**
 * PATCH /api/v1/inventory/:id/quantity
 * Update inventory quantity
 */
export const updateQuantity = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { quantityChange, reason } = req.body;
    const hotelId = req.hotelId!;
    const userId = req.user?.userId;

    const result = await inventoryService.updateQuantity(
        id,
        hotelId,
        quantityChange,
        reason,
        userId
    );

    const response: ApiResponse = {
        success: true,
        data: result,
    };

    res.json(response);
});

/**
 * GET /api/v1/inventory/alerts
 * Get low stock alerts
 */
export const getLowStockAlerts = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;

    const alerts = await inventoryService.getLowStockAlerts(hotelId);

    const response: ApiResponse = {
        success: true,
        data: alerts,
    };

    res.json(response);
});
