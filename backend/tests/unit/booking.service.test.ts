import { BookingService } from '../../src/services/booking.service';
import { prisma } from '../../src/config/database';
import { ConflictError, NotFoundError } from '../../src/middleware';

// Mock Prisma
jest.mock('../../src/config/database', () => ({
    prisma: {
        $transaction: jest.fn(),
        $executeRaw: jest.fn(),
        roomType: {
            findFirst: jest.fn(),
        },
        room: {
            count: jest.fn(),
        },
        booking: {
            count: jest.fn(),
            create: jest.fn(),
            findFirst: jest.fn(),
            findMany: jest.fn(),
        },
        guest: {
            findUnique: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        roomAllocation: {
            findFirst: jest.fn(),
            create: jest.fn(),
        },
    },
}));

describe('BookingService', () => {
    let bookingService: BookingService;

    beforeEach(() => {
        bookingService = new BookingService();
        jest.clearAllMocks();
    });

    describe('createBooking', () => {
        const mockHotelId = '123e4567-e89b-12d3-a456-426614174000';
        const mockRoomTypeId = '123e4567-e89b-12d3-a456-426614174001';
        const mockGuestId = '123e4567-e89b-12d3-a456-426614174002';

        const validBookingInput = {
            guestEmail: 'test@example.com',
            guestFirstName: 'John',
            guestLastName: 'Doe',
            guestPhone: '+1-555-0101',
            roomTypeId: mockRoomTypeId,
            checkInDate: '2025-12-20',
            checkOutDate: '2025-12-23',
            adults: 2,
            children: 0,
            specialRequests: 'Late check-in',
            source: 'DIRECT',
        };

        const mockRoomType = {
            id: mockRoomTypeId,
            hotel_id: mockHotelId,
            name: 'Deluxe Room',
            base_rate: { toNumber: () => 199.00 },
            is_active: true,
        };

        const mockGuest = {
            id: mockGuestId,
            email: 'test@example.com',
            first_name: 'John',
            last_name: 'Doe',
            phone: '+1-555-0101',
            is_vip: false,
        };

        const mockBooking = {
            id: '123e4567-e89b-12d3-a456-426614174003',
            booking_number: 'BK123456',
            hotel_id: mockHotelId,
            guest_id: mockGuestId,
            room_type_id: mockRoomTypeId,
            check_in_date: new Date('2025-12-20'),
            check_out_date: new Date('2025-12-23'),
            adults: 2,
            children: 0,
            status: 'CONFIRMED',
            total_amount: { toNumber: () => 597.00 },
            paid_amount: { toNumber: () => 0 },
            payment_status: 'PENDING',
            special_requests: 'Late check-in',
            created_at: new Date(),
            guest: mockGuest,
            room_type: mockRoomType,
            allocations: [],
        };

        it('should throw NotFoundError when room type does not exist', async () => {
            // Setup transaction mock to actually execute the callback
            (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
                const tx = {
                    $executeRaw: jest.fn(),
                    roomType: { findFirst: jest.fn().mockResolvedValue(null) },
                    room: { count: jest.fn() },
                    booking: { count: jest.fn(), create: jest.fn() },
                    guest: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
                };
                return callback(tx);
            });

            await expect(
                bookingService.createBooking(mockHotelId, validBookingInput)
            ).rejects.toThrow(NotFoundError);
        });

        it('should throw ConflictError when no rooms available', async () => {
            (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
                const tx = {
                    $executeRaw: jest.fn(),
                    roomType: { findFirst: jest.fn().mockResolvedValue(mockRoomType) },
                    room: { count: jest.fn().mockResolvedValue(5) }, // 5 total rooms
                    booking: { count: jest.fn().mockResolvedValue(5) }, // 5 already booked
                    guest: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
                };
                return callback(tx);
            });

            await expect(
                bookingService.createBooking(mockHotelId, validBookingInput)
            ).rejects.toThrow(ConflictError);
        });

        it('should create booking successfully when rooms available', async () => {
            (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
                const tx = {
                    $executeRaw: jest.fn(),
                    roomType: { findFirst: jest.fn().mockResolvedValue(mockRoomType) },
                    room: { count: jest.fn().mockResolvedValue(5) }, // 5 total rooms
                    booking: {
                        count: jest.fn().mockResolvedValue(3), // 3 booked, 2 available
                        create: jest.fn().mockResolvedValue(mockBooking),
                    },
                    guest: {
                        findUnique: jest.fn().mockResolvedValue(null),
                        create: jest.fn().mockResolvedValue(mockGuest),
                        update: jest.fn(),
                    },
                };
                return callback(tx);
            });

            const result = await bookingService.createBooking(mockHotelId, validBookingInput);

            expect(result).toBeDefined();
            expect(result.bookingNumber).toBe('BK123456');
            expect(result.status).toBe('CONFIRMED');
            expect(result.totalAmount).toBe(597.00);
            expect(result.nights).toBe(3);
        });

        it('should use existing guest when email matches', async () => {
            const updateMock = jest.fn().mockResolvedValue(mockGuest);

            (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
                const tx = {
                    $executeRaw: jest.fn(),
                    roomType: { findFirst: jest.fn().mockResolvedValue(mockRoomType) },
                    room: { count: jest.fn().mockResolvedValue(5) },
                    booking: {
                        count: jest.fn().mockResolvedValue(3),
                        create: jest.fn().mockResolvedValue(mockBooking),
                    },
                    guest: {
                        findUnique: jest.fn().mockResolvedValue(mockGuest), // Existing guest
                        create: jest.fn(),
                        update: updateMock,
                    },
                };
                return callback(tx);
            });

            await bookingService.createBooking(mockHotelId, validBookingInput);

            // Should update existing guest, not create new
            expect(updateMock).toHaveBeenCalled();
        });
    });

    describe('getBookingById', () => {
        it('should return null when booking not found', async () => {
            (prisma.booking.findFirst as jest.Mock).mockResolvedValue(null);

            const result = await bookingService.getBookingById(
                '123e4567-e89b-12d3-a456-426614174000',
                '123e4567-e89b-12d3-a456-426614174001'
            );

            expect(result).toBeNull();
        });
    });

    describe('listBookings', () => {
        it('should return paginated bookings', async () => {
            (prisma.booking.findMany as jest.Mock).mockResolvedValue([]);
            (prisma.booking.count as jest.Mock).mockResolvedValue(0);

            const result = await bookingService.listBookings(
                '123e4567-e89b-12d3-a456-426614174000',
                { page: 1, pageSize: 20 }
            );

            expect(result).toEqual({ bookings: [], total: 0 });
        });
    });
});
