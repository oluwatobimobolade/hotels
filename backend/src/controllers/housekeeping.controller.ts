import { Request, Response } from 'express';
import { HousekeepingStatus, HousekeepingPriority } from '@prisma/client';
import { housekeepingService } from '../services';
import { asyncHandler } from '../middleware';
import type { ApiResponse } from '../types';

/**
 * POST /api/v1/housekeeping/tasks
 * Create a housekeeping task
 */
export const createTask = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { roomId, type, priority, assignedToId, scheduledFor, notes } = req.body;

    const task = await housekeepingService.createTask(hotelId, {
        roomId,
        type,
        priority,
        assignedToId,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        notes,
    });

    const response: ApiResponse = {
        success: true,
        data: task,
    };

    res.status(201).json(response);
});

/**
 * GET /api/v1/housekeeping/tasks
 * List housekeeping tasks
 */
export const listTasks = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { status, assignedToId, roomId, page = '1', pageSize = '20' } = req.query;

    const { tasks, total } = await housekeepingService.listTasks(hotelId, {
        status: status as HousekeepingStatus | undefined,
        assignedToId: assignedToId as string | undefined,
        roomId: roomId as string | undefined,
        page: parseInt(page as string, 10),
        pageSize: parseInt(pageSize as string, 10),
    });

    const response: ApiResponse = {
        success: true,
        data: tasks,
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
 * PATCH /api/v1/housekeeping/tasks/:id/status
 * Update task status
 */
export const updateTaskStatus = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;
    const hotelId = req.hotelId!;
    const userId = req.user?.userId;

    const task = await housekeepingService.updateTaskStatus(
        id,
        hotelId,
        status as HousekeepingStatus,
        userId
    );

    const response: ApiResponse = {
        success: true,
        data: task,
    };

    res.json(response);
});
