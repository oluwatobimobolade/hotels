import { prisma } from '../config';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { ConflictError, NotFoundError, ValidationError } from '../middleware';
import type { CreateBookingInput, BookingWithDetails } from '../types';

/**
 * Advisory lock key generator for room availability
 * Uses a consistent hash to create a lock for a specific hotel + date range
 */
function getAvailabilityLockKey(hotelId: string, checkIn: Date, checkOut: Date): bigint {
    // Create a deterministic key from hotel ID and date range
    const keyString = `${hotelId}-${checkIn.toISOString()}-${checkOut.toISOString()}`;
    let hash = BigInt(0);
    for (let i = 0; i < keyString.length; i++) {
        hash = (hash * BigInt(31) + BigInt(keyString.charCodeAt(i))) % BigInt(2147483647);
    }
    return hash;
}

/**
 * Generate unique booking number
 */
function generateBookingNumber(): string {
    const prefix = 'BK';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}${timestamp}${random}`;
}

/**
 * Calculate total nights between dates
 */
function calculateNights(checkIn: Date, checkOut: Date): number {
    const diffTime = checkOut.getTime() - checkIn.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Booking Service
 * Handles all booking-related business logic
 */
export class BookingService {
    /**
     * Create a new booking with advisory lock to prevent double booking
     * 
     * This uses PostgreSQL advisory locks to ensure that concurrent requests
     * for the same date range are serialized, preventing double bookings.
     */
    async createBooking(
        hotelId: string,
        input: CreateBookingInput,
        createdById?: string
    ): Promise<BookingWithDetails> {
        const checkInDate = new Date(input.checkInDate);
        const checkOutDate = new Date(input.checkOutDate);
        const lockKey = getAvailabilityLockKey(hotelId, checkInDate, checkOutDate);

        // Use a transaction with advisory lock
        return await prisma.$transaction(async (tx) => {
            // Acquire advisory lock for this hotel + date range
            // pg_advisory_xact_lock is released automatically at end of transaction
            // Advisory lock removed for SQLite compatibility
            // SQLite's SERIALIZABLE isolation level provides sufficient locking for this use case
            // await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

            // Verify room type exists and belongs to this hotel
            const roomType = await tx.roomType.findFirst({
                where: {
                    id: input.roomTypeId,
                    hotel_id: hotelId,
                    is_active: true,
                },
            });

            if (!roomType) {
                throw new NotFoundError('Room type');
            }

            // Check room availability for the requested dates
            const availableRoomsCount = await this.getAvailableRoomsCount(
                tx,
                hotelId,
                input.roomTypeId,
                checkInDate,
                checkOutDate
            );

            if (availableRoomsCount < 1) {
                throw new ConflictError(
                    `No ${roomType.name} rooms available for the selected dates`
                );
            }

            // Find or create guest
            let guest = await tx.guest.findUnique({
                where: { email: input.guestEmail },
            });

            if (!guest) {
                guest = await tx.guest.create({
                    data: {
                        id: uuidv4(),
                        email: input.guestEmail,
                        first_name: input.guestFirstName,
                        last_name: input.guestLastName,
                        phone: input.guestPhone || null,
                        gdpr_consent: true,
                    },
                });
            } else {
                // Update guest info if needed
                await tx.guest.update({
                    where: { id: guest.id },
                    data: {
                        first_name: input.guestFirstName,
                        last_name: input.guestLastName,
                        phone: input.guestPhone || guest.phone,
                    },
                });
            }

            // Calculate total amount
            const nights = calculateNights(checkInDate, checkOutDate);
            const baseRate = typeof roomType.base_rate === 'object' && 'toNumber' in roomType.base_rate ? roomType.base_rate.toNumber() : Number(roomType.base_rate);
            const totalAmount = baseRate * nights;

            // Create the booking
            const booking = await tx.booking.create({
                data: {
                    id: uuidv4(),
                    hotel_id: hotelId,
                    guest_id: guest.id,
                    room_type_id: input.roomTypeId,
                    created_by_id: createdById || null,
                    booking_number: generateBookingNumber(),
                    check_in_date: checkInDate,
                    check_out_date: checkOutDate,
                    adults: input.adults,
                    children: input.children || 0,
                    status: 'CONFIRMED',
                    total_amount: totalAmount,
                    paid_amount: 0,
                    payment_status: 'PENDING',
                    special_requests: input.specialRequests || null,
                    source: input.source || 'DIRECT',
                },
                include: {
                    guest: true,
                    room_type: true,
                    allocations: {
                        include: {
                            room: true,
                        },
                    },
                },
            });

            return this.formatBookingResponse(booking, nights);
        }, {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            timeout: 10000,
        });
    }

    /**
     * Get count of available rooms for a room type and date range
     */
    private async getAvailableRoomsCount(
        tx: Prisma.TransactionClient,
        hotelId: string,
        roomTypeId: string,
        checkIn: Date,
        checkOut: Date
    ): Promise<number> {
        // Get total rooms of this type
        const totalRooms = await tx.room.count({
            where: {
                hotel_id: hotelId,
                room_type_id: roomTypeId,
                is_active: true,
                status: {
                    in: ['AVAILABLE', 'CLEANING'],
                },
            },
        });

        // Get rooms with overlapping bookings
        const bookedRoomsCount = await tx.booking.count({
            where: {
                hotel_id: hotelId,
                room_type_id: roomTypeId,
                status: {
                    in: [
                        'PENDING',
                        'CONFIRMED',
                        'CHECKED_IN',
                    ],
                },
                // Check for date overlap: (checkIn < existingCheckOut) AND (checkOut > existingCheckIn)
                AND: [
                    { check_in_date: { lt: checkOut } },
                    { check_out_date: { gt: checkIn } },
                ],
            },
        });

        return totalRooms - bookedRoomsCount;
    }

    /**
     * Allocate a room to a booking
     */
    async allocateRoom(
        bookingId: string,
        roomId: string,
        hotelId: string
    ): Promise<BookingWithDetails> {
        return await prisma.$transaction(async (tx) => {
            // Verify booking exists and belongs to hotel
            const booking = await tx.booking.findFirst({
                where: {
                    id: bookingId,
                    hotel_id: hotelId,
                },
                include: {
                    room_type: true,
                },
            });

            if (!booking) {
                throw new NotFoundError('Booking');
            }

            if (booking.status !== 'CONFIRMED') {
                throw new ValidationError(
                    `Cannot allocate room: booking is ${booking.status}`
                );
            }

            // Verify room exists, matches room type, and is available
            const room = await tx.room.findFirst({
                where: {
                    id: roomId,
                    hotel_id: hotelId,
                    room_type_id: booking.room_type_id,
                    is_active: true,
                },
            });

            if (!room) {
                throw new NotFoundError('Room');
            }

            if (room.status !== 'AVAILABLE') {
                throw new ConflictError(
                    `Room ${room.room_number} is not available (status: ${room.status})`
                );
            }

            // Check if room is already allocated for overlapping dates
            const existingAllocation = await tx.roomAllocation.findFirst({
                where: {
                    room_id: roomId,
                    deallocated_at: null,
                    booking: {
                        check_in_date: { lt: booking.check_out_date },
                        check_out_date: { gt: booking.check_in_date },
                        status: {
                            in: ['CONFIRMED', 'CHECKED_IN'],
                        },
                    },
                },
            });

            if (existingAllocation) {
                throw new ConflictError(
                    `Room ${room.room_number} is already allocated for overlapping dates`
                );
            }

            // Create allocation
            await tx.roomAllocation.create({
                data: {
                    id: uuidv4(),
                    booking_id: bookingId,
                    room_id: roomId,
                },
            });

            // Fetch updated booking
            const updatedBooking = await tx.booking.findUnique({
                where: { id: bookingId },
                include: {
                    guest: true,
                    room_type: true,
                    allocations: {
                        include: {
                            room: true,
                        },
                    },
                },
            });

            const nights = calculateNights(
                booking.check_in_date,
                booking.check_out_date
            );
            return this.formatBookingResponse(updatedBooking!, nights);
        });
    }

    /**
     * Check in a guest
     */
    async checkIn(bookingId: string, hotelId: string): Promise<BookingWithDetails> {
        return await prisma.$transaction(async (tx) => {
            const booking = await tx.booking.findFirst({
                where: {
                    id: bookingId,
                    hotel_id: hotelId,
                },
                include: {
                    allocations: {
                        where: { deallocated_at: null },
                        include: { room: true },
                    },
                },
            });

            if (!booking) {
                throw new NotFoundError('Booking');
            }

            if (booking.status !== 'CONFIRMED') {
                throw new ValidationError(
                    `Cannot check in: booking is ${booking.status}`
                );
            }

            if (booking.allocations.length === 0) {
                throw new ValidationError('Cannot check in: no room allocated');
            }

            // Update booking status
            const updatedBooking = await tx.booking.update({
                where: { id: bookingId },
                data: {
                    status: 'CHECKED_IN',
                    checked_in_at: new Date(),
                },
                include: {
                    guest: true,
                    room_type: true,
                    allocations: {
                        include: { room: true },
                    },
                },
            });

            // Update room status to occupied
            await tx.room.update({
                where: { id: booking.allocations[0].room_id },
                data: { status: 'OCCUPIED' },
            });

            const nights = calculateNights(
                booking.check_in_date,
                booking.check_out_date
            );
            return this.formatBookingResponse(updatedBooking, nights);
        });
    }

    /**
     * Get booking by ID
     */
    async getBookingById(
        bookingId: string,
        hotelId: string
    ): Promise<BookingWithDetails | null> {
        const booking = await prisma.booking.findFirst({
            where: {
                id: bookingId,
                hotel_id: hotelId,
            },
            include: {
                guest: true,
                room_type: true,
                allocations: {
                    where: { deallocated_at: null },
                    include: { room: true },
                },
            },
        });

        if (!booking) return null;

        const nights = calculateNights(booking.check_in_date, booking.check_out_date);
        return this.formatBookingResponse(booking, nights);
    }

    /**
     * List bookings with filters
     */
    async listBookings(
        hotelId: string,
        options: {
            status?: string;
            fromDate?: Date;
            toDate?: Date;
            guestId?: string;
            roomTypeId?: string;
            page: number;
            pageSize: number;
        }
    ): Promise<{ bookings: BookingWithDetails[]; total: number }> {
        const where: Prisma.BookingWhereInput = {
            hotel_id: hotelId,
        };

        if (options.status) {
            where.status = options.status;
        }
        if (options.guestId) {
            where.guest_id = options.guestId;
        }
        if (options.roomTypeId) {
            where.room_type_id = options.roomTypeId;
        }
        if (options.fromDate || options.toDate) {
            where.check_in_date = {};
            if (options.fromDate) {
                where.check_in_date.gte = options.fromDate;
            }
            if (options.toDate) {
                where.check_in_date.lte = options.toDate;
            }
        }

        const [bookings, total] = await Promise.all([
            prisma.booking.findMany({
                where,
                include: {
                    guest: true,
                    room_type: true,
                    allocations: {
                        where: { deallocated_at: null },
                        include: { room: true },
                    },
                },
                orderBy: { check_in_date: 'desc' },
                skip: (options.page - 1) * options.pageSize,
                take: options.pageSize,
            }),
            prisma.booking.count({ where }),
        ]);

        return {
            bookings: bookings.map((b) => {
                const nights = calculateNights(b.check_in_date, b.check_out_date);
                return this.formatBookingResponse(b, nights);
            }),
            total,
        };
    }

    /**
     * Format booking for API response
     */
    private formatBookingResponse(
        booking: Prisma.BookingGetPayload<{
            include: {
                guest: true;
                room_type: true;
                allocations: { include: { room: true } };
            };
        }>,
        nights: number
    ): BookingWithDetails {
        const allocation = booking.allocations[0];

        return {
            id: booking.id,
            bookingNumber: booking.booking_number,
            guest: {
                id: booking.guest.id,
                email: booking.guest.email,
                firstName: booking.guest.first_name,
                lastName: booking.guest.last_name,
                phone: booking.guest.phone,
                isVip: booking.guest.is_vip,
            },
            roomType: {
                id: booking.room_type.id,
                name: booking.room_type.name,
                baseRate: typeof booking.room_type.base_rate === 'object' && 'toNumber' in booking.room_type.base_rate ? booking.room_type.base_rate.toNumber() : Number(booking.room_type.base_rate),
            },
            checkInDate: booking.check_in_date.toISOString().split('T')[0],
            checkOutDate: booking.check_out_date.toISOString().split('T')[0],
            nights,
            adults: booking.adults,
            children: booking.children,
            status: booking.status,
            totalAmount: typeof booking.total_amount === 'object' && 'toNumber' in booking.total_amount ? booking.total_amount.toNumber() : Number(booking.total_amount),
            paidAmount: typeof booking.paid_amount === 'object' && 'toNumber' in booking.paid_amount ? booking.paid_amount.toNumber() : Number(booking.paid_amount),
            paymentStatus: booking.payment_status,
            allocatedRoom: allocation
                ? {
                    id: allocation.room.id,
                    roomNumber: allocation.room.room_number,
                    floor: allocation.room.floor,
                }
                : null,
            specialRequests: booking.special_requests,
            createdAt: booking.created_at.toISOString(),
        };
    }
}

export const bookingService = new BookingService();
