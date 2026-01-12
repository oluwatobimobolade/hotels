import apiClient from './client';
import type { ApiResponse } from '@/types';

export interface HousekeepingTask {
    id: string;
    roomId: string;
    roomNumber: string;
    taskType: 'CLEANING' | 'MAINTENANCE' | 'INSPECTION';
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'VERIFIED';
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    assignedTo?: {
        id: string;
        firstName: string;
        lastName: string;
    };
    description?: string;
    dueDate?: string;
    createdAt: string;
}

export interface CreateTaskInput {
    roomId: string;
    taskType: 'CLEANING' | 'MAINTENANCE' | 'INSPECTION';
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    description?: string;
    assigneeId?: string;
    dueDate?: string;
}

export const housekeepingApi = {
    list: async (params?: {
        status?: string;
        priority?: string;
        assigneeId?: string;
        page?: number;
        pageSize?: number;
    }): Promise<{ tasks: HousekeepingTask[]; total: number }> => {
        const response = await apiClient.get<ApiResponse<HousekeepingTask[]>>('/housekeeping/tasks', { params });
        return {
            tasks: response.data.data || [],
            total: response.data.meta?.total || 0,
        };
    },

    create: async (input: CreateTaskInput): Promise<HousekeepingTask> => {
        const payload = {
            roomId: input.roomId,
            type: input.taskType,       // Map taskType -> type
            priority: input.priority,
            notes: input.description,   // Map description -> notes
            assignedToId: input.assigneeId,
            scheduledFor: input.dueDate
        };
        const response = await apiClient.post<ApiResponse<HousekeepingTask>>('/housekeeping/tasks', payload);
        return response.data.data!;
    },

    updateStatus: async (taskId: string, status: string): Promise<HousekeepingTask> => {
        const response = await apiClient.patch<ApiResponse<HousekeepingTask>>(`/housekeeping/tasks/${taskId}/status`, { status });
        return response.data.data!;
    },
};
