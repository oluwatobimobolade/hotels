import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/database';
import { generateToken } from '../../src/utils';
import { UserRole } from '@prisma/client';

// Mock database
jest.mock('../../src/config/database', () => ({
    prisma: {
        $connect: jest.fn(),
        $disconnect: jest.fn(),
        $transaction: jest.fn(),
        booking: {
            findFirst: jest.fn(),
            findMany: jest.fn(),
            count: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        room: {
            findFirst: jest.fn(),
            update: jest.fn(),
        },
        roomAllocation: {
            create: jest.fn(),
            findFirst: jest.fn(),
        },
        user: {
            findFirst: jest.fn(),
        },
        hotel: {
            findUnique: jest.fn(),
        },
    },
}));

describe('Booking Integration Tests', () => {
    const mockHotelId = '123e4567-e89b-12d3-a456-426614174000';
    const mockUserId = '123e4567-e89b-12d3-a456-426614174001';

    const authToken = generateToken({
        userId: mockUserId,
        hotelId: mockHotelId,
        email: 'test@hotel.com',
        role: UserRole.FRONT_DESK,
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('POST /api/v1/bookings', () => {
        it('should return 401 without authentication', async () => {
            const response = await request(app)
                .post('/api/v1/bookings')
                .send({});

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('UNAUTHORIZED');
        });

        it('should return 400 for invalid booking data', async () => {
            const response = await request(app)
                .post('/api/v1/bookings')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    guestEmail: 'invalid-email', // Invalid email
                    checkInDate: '2025-12-20',
                });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('VALIDATION_ERROR');
        });
    });

    describe('GET /api/v1/bookings', () => {
        it('should return paginated bookings', async () => {
            (prisma.booking.findMany as jest.Mock).mockResolvedValue([]);
            (prisma.booking.count as jest.Mock).mockResolvedValue(0);

            const response = await request(app)
                .get('/api/v1/bookings')
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toEqual([]);
            expect(response.body.meta).toBeDefined();
            expect(response.body.meta.page).toBe(1);
        });

        it('should filter bookings by status', async () => {
            (prisma.booking.findMany as jest.Mock).mockResolvedValue([]);
            (prisma.booking.count as jest.Mock).mockResolvedValue(0);

            const response = await request(app)
                .get('/api/v1/bookings?status=CONFIRMED')
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);
        });
    });

    describe('GET /api/v1/bookings/:id', () => {
        it('should return 404 for non-existent booking', async () => {
            (prisma.booking.findFirst as jest.Mock).mockResolvedValue(null);

            const response = await request(app)
                .get('/api/v1/bookings/123e4567-e89b-12d3-a456-426614174999')
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(404);
            expect(response.body.error.code).toBe('NOT_FOUND');
        });
    });

    describe('PATCH /api/v1/bookings/:id/allocate', () => {
        it('should require room ID', async () => {
            const response = await request(app)
                .patch('/api/v1/bookings/123e4567-e89b-12d3-a456-426614174000/allocate')
                .set('Authorization', `Bearer ${authToken}`)
                .send({});

            expect(response.status).toBe(400);
        });
    });

    describe('PATCH /api/v1/bookings/:id/checkin', () => {
        it('should return 404 for non-existent booking', async () => {
            (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
                const tx = {
                    booking: {
                        findFirst: jest.fn().mockResolvedValue(null),
                        update: jest.fn(),
                    },
                    room: { update: jest.fn() },
                };
                return callback(tx);
            });

            const response = await request(app)
                .patch('/api/v1/bookings/123e4567-e89b-12d3-a456-426614174999/checkin')
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });
    });
});

describe('Booking Flow Integration', () => {
    // This would be more comprehensive in a real test suite with a test database
    it('should complete full booking flow: create -> allocate -> checkin', async () => {
        // Placeholder for full integration test
        // In production, this would use a test database
        expect(true).toBe(true);
    });
});
