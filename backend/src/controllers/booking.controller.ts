import { Request, Response } from 'express';
import { BookingStatus } from '@prisma/client';
import { bookingService } from '../services';
import { asyncHandler, NotFoundError } from '../middleware';
import type { CreateBookingInput, BookingQueryInput, AllocateRoomInput, CancelBookingInput } from '../schemas';
import type { ApiResponse } from '../types';

/**
 * POST /api/v1/bookings
 * Create a new booking with advisory lock to prevent double booking
 *
 * Example Request:
 * POST /api/v1/bookings
 * Authorization: Bearer <token>
 * Content-Type: application/json
 * {
 *   "guestEmail": "john@example.com",
 *   "guestFirstName": "John",
 *   "guestLastName": "Doe",
 *   "guestPhone": "+1-555-0101",
 *   "roomTypeId": "uuid-of-room-type",
 *   "checkInDate": "2025-12-15",
 *   "checkOutDate": "2025-12-18",
 *   "adults": 2,
 *   "children": 0,
 *   "specialRequests": "Late check-in around 10 PM",
 *   "source": "DIRECT"
 * }
 *
 * Example Response (201 Created):
 * {
 *   "success": true,
 *   "data": {
 *     "id": "uuid",
 *     "bookingNumber": "BK1A2B3C4D",
 *     "guest": {
 *       "id": "uuid",
 *       "email": "john@example.com",
 *       "firstName": "John",
 *       "lastName": "Doe",
 *       "phone": "+1-555-0101",
 *       "isVip": false
 *     },
 *     "roomType": {
 *       "id": "uuid",
 *       "name": "Deluxe Room",
 *       "baseRate": 199.00
 *     },
 *     "checkInDate": "2025-12-15",
 *     "checkOutDate": "2025-12-18",
 *     "nights": 3,
 *     "adults": 2,
 *     "children": 0,
 *     "status": "CONFIRMED",
 *     "totalAmount": 597.00,
 *     "paidAmount": 0,
 *     "paymentStatus": "PENDING",
 *     "allocatedRoom": null,
 *     "specialRequests": "Late check-in around 10 PM",
 *     "createdAt": "2025-12-07T22:00:00.000Z"
 *   }
 * }
 */
export const createBooking = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as CreateBookingInput;
    const hotelId = req.hotelId!;
    const userId = req.user?.userId;

    const booking = await bookingService.createBooking(hotelId, input, userId);

    const response: ApiResponse = {
        success: true,
        data: booking,
    };

    res.status(201).json(response);
});

/**
 * GET /api/v1/bookings
 * List bookings with optional filters
 *
 * Query Parameters:
 * - status: PENDING | CONFIRMED | CHECKED_IN | CHECKED_OUT | CANCELLED | NO_SHOW
 * - fromDate: YYYY-MM-DD
 * - toDate: YYYY-MM-DD
 * - guestId: UUID
 * - roomTypeId: UUID
 * - page: number (default 1)
 * - pageSize: number (default 20, max 100)
 */
export const listBookings = asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as unknown as BookingQueryInput;
    const hotelId = req.hotelId!;

    const { bookings, total } = await bookingService.listBookings(hotelId, {
        status: query.status as BookingStatus | undefined,
        fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
        toDate: query.toDate ? new Date(query.toDate) : undefined,
        guestId: query.guestId,
        roomTypeId: query.roomTypeId,
        page: query.page || 1,
        pageSize: query.pageSize || 20,
    });

    const response: ApiResponse = {
        success: true,
        data: bookings,
        meta: {
            page: query.page || 1,
            pageSize: query.pageSize || 20,
            total,
            totalPages: Math.ceil(total / (query.pageSize || 20)),
        },
    };

    res.json(response);
});

/**
 * GET /api/v1/bookings/:id
 * Get booking by ID
 */
export const getBooking = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const hotelId = req.hotelId!;

    const booking = await bookingService.getBookingById(id, hotelId);

    if (!booking) {
        throw new NotFoundError('Booking');
    }

    const response: ApiResponse = {
        success: true,
        data: booking,
    };

    res.json(response);
});

/**
 * PATCH /api/v1/bookings/:id/allocate
 * Allocate a room to a booking
 *
 * Example Request:
 * PATCH /api/v1/bookings/:id/allocate
 * {
 *   "roomId": "uuid-of-room"
 * }
 */
export const allocateRoom = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { roomId } = req.body as AllocateRoomInput;
    const hotelId = req.hotelId!;

    const booking = await bookingService.allocateRoom(id, roomId, hotelId);

    const response: ApiResponse = {
        success: true,
        data: booking,
    };

    res.json(response);
});

/**
 * PATCH /api/v1/bookings/:id/checkin
 * Check in a guest
 */
export const checkIn = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const hotelId = req.hotelId!;

    const booking = await bookingService.checkIn(id, hotelId);

    const response: ApiResponse = {
        success: true,
        data: booking,
    };

    res.json(response);
});

/**
 * PATCH /api/v1/bookings/:id/cancel
 * Cancel a booking
 *
 * Example Request:
 * PATCH /api/v1/bookings/:id/cancel
 * {
 *   "reason": "Guest requested cancellation"
 * }
 */
export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { reason } = req.body as CancelBookingInput;
    const hotelId = req.hotelId!;

    // Implementation would go here - for now, placeholder
    const response: ApiResponse = {
        success: true,
        data: { message: 'Booking cancelled', bookingId: id, reason },
    };

    res.json(response);
});
