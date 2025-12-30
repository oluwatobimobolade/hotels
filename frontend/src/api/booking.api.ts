import apiClient from './client';
import type { ApiResponse, Booking, CreateBookingInput, RoomType, Room } from '@/types';

interface BookingsResponse {
    bookings: Booking[];
    meta: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    };
}

export const bookingApi = {
    list: async (params?: {
        status?: string;
        fromDate?: string;
        toDate?: string;
        page?: number;
        pageSize?: number;
    }): Promise<{ bookings: Booking[]; total: number }> => {
        const response = await apiClient.get<ApiResponse<Booking[]>>('/bookings', { params });
        return {
            bookings: response.data.data || [],
            total: response.data.meta?.total || 0,
        };
    },

    getById: async (id: string): Promise<Booking> => {
        const response = await apiClient.get<ApiResponse<Booking>>(`/bookings/${id}`);
        return response.data.data!;
    },

    create: async (input: CreateBookingInput): Promise<Booking> => {
        const response = await apiClient.post<ApiResponse<Booking>>('/bookings', input);
        return response.data.data!;
    },

    allocateRoom: async (bookingId: string, roomId: string): Promise<Booking> => {
        const response = await apiClient.patch<ApiResponse<Booking>>(
            `/bookings/${bookingId}/allocate`,
            { roomId }
        );
        return response.data.data!;
    },

    checkIn: async (bookingId: string): Promise<Booking> => {
        const response = await apiClient.patch<ApiResponse<Booking>>(
            `/bookings/${bookingId}/checkin`
        );
        return response.data.data!;
    },

    cancel: async (bookingId: string, reason: string): Promise<void> => {
        await apiClient.patch(`/bookings/${bookingId}/cancel`, { reason });
    },
};

export const roomApi = {
    listTypes: async (): Promise<RoomType[]> => {
        const response = await apiClient.get<ApiResponse<RoomType[]>>('/room-types');
        return response.data.data || [];
    },

    list: async (params?: {
        status?: string;
        roomTypeId?: string;
    }): Promise<Room[]> => {
        const response = await apiClient.get<ApiResponse<Room[]>>('/rooms', { params });
        return response.data.data || [];
    },
};
