import { prisma } from '../config';
import { HousekeepingStatus, HousekeepingPriority, Prisma, RoomStatus } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { NotFoundError, ValidationError } from '../middleware';
import type { HousekeepingTaskWithDetails } from '../types';

/**
 * Housekeeping Service
 * Handles housekeeping task management
 */
export class HousekeepingService {
    /**
     * Create a housekeeping task
     */
    async createTask(
        hotelId: string,
        input: {
            roomId: string;
            type: string;
            priority?: HousekeepingPriority;
            assignedToId?: string;
            scheduledFor?: Date;
            notes?: string;
        }
    ): Promise<HousekeepingTaskWithDetails> {
        // Verify room exists
        const room = await prisma.room.findFirst({
            where: { id: input.roomId, hotel_id: hotelId },
        });

        if (!room) {
            throw new NotFoundError('Room');
        }

        const task = await prisma.housekeepingTask.create({
            data: {
                id: uuidv4(),
                hotel_id: hotelId,
                room_id: input.roomId,
                assigned_to_id: input.assignedToId || null,
                type: input.type,
                priority: input.priority || HousekeepingPriority.MEDIUM,
                scheduled_for: input.scheduledFor || new Date(),
                notes: input.notes || null,
            },
            include: {
                room: {
                    include: { room_type: true },
                },
                assigned_to: true,
            },
        });

        // Update room status to cleaning
        await prisma.room.update({
            where: { id: input.roomId },
            data: { status: RoomStatus.CLEANING },
        });

        return this.formatTaskResponse(task);
    }

    /**
     * Update task status
     */
    async updateTaskStatus(
        taskId: string,
        hotelId: string,
        status: HousekeepingStatus,
        userId?: string
    ): Promise<HousekeepingTaskWithDetails> {
        const task = await prisma.housekeepingTask.findFirst({
            where: { id: taskId, hotel_id: hotelId },
        });

        if (!task) {
            throw new NotFoundError('Housekeeping task');
        }

        const updateData: Prisma.HousekeepingTaskUpdateInput = { status };

        if (status === HousekeepingStatus.IN_PROGRESS && !task.started_at) {
            updateData.started_at = new Date();
        }

        if (status === HousekeepingStatus.COMPLETED) {
            updateData.completed_at = new Date();
            if (task.started_at) {
                updateData.duration_minutes = Math.round(
                    (new Date().getTime() - task.started_at.getTime()) / 60000
                );
            }
        }

        if (status === HousekeepingStatus.VERIFIED) {
            updateData.verified_at = new Date();
            updateData.verified_by = userId;

            // Set room back to available
            await prisma.room.update({
                where: { id: task.room_id },
                data: { status: RoomStatus.AVAILABLE },
            });
        }

        const updatedTask = await prisma.housekeepingTask.update({
            where: { id: taskId },
            data: updateData,
            include: {
                room: { include: { room_type: true } },
                assigned_to: true,
            },
        });

        return this.formatTaskResponse(updatedTask);
    }

    /**
     * List housekeeping tasks
     */
    async listTasks(
        hotelId: string,
        options: {
            status?: HousekeepingStatus;
            assignedToId?: string;
            roomId?: string;
            page: number;
            pageSize: number;
        }
    ): Promise<{ tasks: HousekeepingTaskWithDetails[]; total: number }> {
        const where: Prisma.HousekeepingTaskWhereInput = { hotel_id: hotelId };

        if (options.status) where.status = options.status;
        if (options.assignedToId) where.assigned_to_id = options.assignedToId;
        if (options.roomId) where.room_id = options.roomId;

        const [tasks, total] = await Promise.all([
            prisma.housekeepingTask.findMany({
                where,
                include: {
                    room: { include: { room_type: true } },
                    assigned_to: true,
                },
                orderBy: [
                    { priority: 'desc' },
                    { scheduled_for: 'asc' },
                ],
                skip: (options.page - 1) * options.pageSize,
                take: options.pageSize,
            }),
            prisma.housekeepingTask.count({ where }),
        ]);

        return {
            tasks: tasks.map(this.formatTaskResponse),
            total,
        };
    }

    private formatTaskResponse(
        task: Prisma.HousekeepingTaskGetPayload<{
            include: { room: { include: { room_type: true } }; assigned_to: true };
        }>
    ): HousekeepingTaskWithDetails {
        return {
            id: task.id,
            room: {
                id: task.room.id,
                roomNumber: task.room.room_number,
                floor: task.room.floor,
                roomType: task.room.room_type.name,
            },
            assignedTo: task.assigned_to
                ? {
                    id: task.assigned_to.id,
                    firstName: task.assigned_to.first_name,
                    lastName: task.assigned_to.last_name,
                }
                : null,
            type: task.type,
            status: task.status,
            priority: task.priority,
            notes: task.notes,
            scheduledFor: task.scheduled_for.toISOString(),
            startedAt: task.started_at?.toISOString() || null,
            completedAt: task.completed_at?.toISOString() || null,
            durationMinutes: task.duration_minutes,
        };
    }
}

export const housekeepingService = new HousekeepingService();
