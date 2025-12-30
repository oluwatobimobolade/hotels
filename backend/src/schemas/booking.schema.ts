import { z } from 'zod';

export const createBookingSchema = z.object({
    // Guest information
    guestEmail: z.string().email('Invalid guest email'),
    guestFirstName: z.string().min(1, 'Guest first name is required').max(100),
    guestLastName: z.string().min(1, 'Guest last name is required').max(100),
    guestPhone: z.string().max(50).optional(),

    // Booking details
    roomTypeId: z.string().uuid('Invalid room type ID'),
    checkInDate: z.string().date('Invalid check-in date format (use YYYY-MM-DD)'),
    checkOutDate: z.string().date('Invalid check-out date format (use YYYY-MM-DD)'),
    adults: z.number().int().positive().max(10).default(1),
    children: z.number().int().min(0).max(10).default(0),

    // Optional
    specialRequests: z.string().max(1000).optional(),
    source: z.string().max(50).optional(),
}).refine(
    (data) => new Date(data.checkInDate) < new Date(data.checkOutDate),
    { message: 'Check-in date must be before check-out date', path: ['checkOutDate'] }
).refine(
    (data) => new Date(data.checkInDate) >= new Date(new Date().setHours(0, 0, 0, 0)),
    { message: 'Check-in date cannot be in the past', path: ['checkInDate'] }
);

export const updateBookingSchema = z.object({
    checkInDate: z.string().date().optional(),
    checkOutDate: z.string().date().optional(),
    adults: z.number().int().positive().max(10).optional(),
    children: z.number().int().min(0).max(10).optional(),
    specialRequests: z.string().max(1000).optional(),
    internalNotes: z.string().max(1000).optional(),
}).refine(
    (data) => {
        if (data.checkInDate && data.checkOutDate) {
            return new Date(data.checkInDate) < new Date(data.checkOutDate);
        }
        return true;
    },
    { message: 'Check-in date must be before check-out date' }
);

export const allocateRoomSchema = z.object({
    roomId: z.string().uuid('Invalid room ID'),
});

export const cancelBookingSchema = z.object({
    reason: z.string().min(1, 'Cancellation reason is required').max(500),
});

export const bookingQuerySchema = z.object({
    status: z.enum(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW']).optional(),
    fromDate: z.string().date().optional(),
    toDate: z.string().date().optional(),
    guestId: z.string().uuid().optional(),
    roomTypeId: z.string().uuid().optional(),
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type AllocateRoomInput = z.infer<typeof allocateRoomSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type BookingQueryInput = z.infer<typeof bookingQuerySchema>;

export const idParamSchema = z.object({
    id: z.string().uuid('Invalid ID format'),
});
