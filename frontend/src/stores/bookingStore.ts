import { create } from 'zustand';
import type { Booking, CreateBookingInput, RoomType } from '@/types';
import { bookingApi, roomApi } from '@/api/booking.api';

interface BookingState {
    bookings: Booking[];
    roomTypes: RoomType[];
    selectedBooking: Booking | null;
    isLoading: boolean;
    error: string | null;
    pagination: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    };

    fetchBookings: (params?: {
        status?: string;
        fromDate?: string;
        toDate?: string;
        page?: number;
    }) => Promise<void>;
    fetchRoomTypes: () => Promise<void>;
    createBooking: (input: CreateBookingInput) => Promise<Booking>;
    selectBooking: (booking: Booking | null) => void;
    allocateRoom: (bookingId: string, roomId: string) => Promise<void>;
    checkIn: (bookingId: string) => Promise<void>;
    clearError: () => void;
}

export const useBookingStore = create<BookingState>((set, get) => ({
    bookings: [],
    roomTypes: [],
    selectedBooking: null,
    isLoading: false,
    error: null,
    pagination: {
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0,
    },

    fetchBookings: async (params) => {
        set({ isLoading: true, error: null });
        try {
            const { bookings, total } = await bookingApi.list({
                ...params,
                pageSize: get().pagination.pageSize,
            });
            set({
                bookings,
                isLoading: false,
                pagination: {
                    ...get().pagination,
                    page: params?.page || 1,
                    total,
                    totalPages: Math.ceil(total / get().pagination.pageSize),
                },
            });
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to fetch bookings',
                isLoading: false,
            });
        }
    },

    fetchRoomTypes: async () => {
        try {
            const roomTypes = await roomApi.listTypes();
            set({ roomTypes });
        } catch (error) {
            console.error('Failed to fetch room types:', error);
        }
    },

    createBooking: async (input) => {
        set({ isLoading: true, error: null });
        try {
            const booking = await bookingApi.create(input);
            set((state) => ({
                bookings: [booking, ...state.bookings],
                isLoading: false,
            }));
            return booking;
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to create booking',
                isLoading: false,
            });
            throw error;
        }
    },

    selectBooking: (booking) => set({ selectedBooking: booking }),

    allocateRoom: async (bookingId, roomId) => {
        set({ isLoading: true, error: null });
        try {
            const updatedBooking = await bookingApi.allocateRoom(bookingId, roomId);
            set((state) => ({
                bookings: state.bookings.map((b) =>
                    b.id === bookingId ? updatedBooking : b
                ),
                selectedBooking:
                    state.selectedBooking?.id === bookingId
                        ? updatedBooking
                        : state.selectedBooking,
                isLoading: false,
            }));
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to allocate room',
                isLoading: false,
            });
            throw error;
        }
    },

    checkIn: async (bookingId) => {
        set({ isLoading: true, error: null });
        try {
            const updatedBooking = await bookingApi.checkIn(bookingId);
            set((state) => ({
                bookings: state.bookings.map((b) =>
                    b.id === bookingId ? updatedBooking : b
                ),
                selectedBooking:
                    state.selectedBooking?.id === bookingId
                        ? updatedBooking
                        : state.selectedBooking,
                isLoading: false,
            }));
        } catch (error) {
            set({
                error: error instanceof Error ? error.message : 'Failed to check in',
                isLoading: false,
            });
            throw error;
        }
    },

    clearError: () => set({ error: null }),
}));
