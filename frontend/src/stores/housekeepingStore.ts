import { create } from 'zustand';
import type { HousekeepingTask, CreateTaskInput } from '@/api/housekeeping.api';
import { housekeepingApi } from '@/api/housekeeping.api';

interface HousekeepingState {
    tasks: HousekeepingTask[];
    isLoading: boolean;
    error: string | null;

    fetchTasks: (params?: { status?: string }) => Promise<void>;
    createTask: (input: CreateTaskInput) => Promise<void>;
    updateTaskStatus: (taskId: string, status: string) => Promise<void>;
}

export const useHousekeepingStore = create<HousekeepingState>((set, get) => ({
    tasks: [],
    isLoading: false,
    error: null,

    fetchTasks: async (params) => {
        set({ isLoading: true, error: null });
        try {
            const { tasks } = await housekeepingApi.list(params);
            set({ tasks, isLoading: false });
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to fetch tasks',
                isLoading: false,
            });
        }
    },

    createTask: async (input) => {
        set({ isLoading: true, error: null });
        try {
            const newTask = await housekeepingApi.create(input);
            set((state) => ({
                tasks: [newTask, ...state.tasks],
                isLoading: false,
            }));
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to create task',
                isLoading: false,
            });
            throw error; // Re-throw to let component handle success/failure UI
        }
    },

    updateTaskStatus: async (taskId, status) => {
        // Optimistic update could go here, but keeping it simple for now
        try {
            const updatedTask = await housekeepingApi.updateStatus(taskId, status);
            set((state) => ({
                tasks: state.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
            }));
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to update task status',
            });
        }
    },
}));
