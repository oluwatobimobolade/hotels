import { Router, Request, Response } from 'express';
import { prisma } from '../../config';
import { authenticate, injectHotelId, asyncHandler } from '../../middleware';
import type { ApiResponse } from '../../types';

import authRoutes from './auth.routes';
import bookingRoutes from './booking.routes';
import housekeepingRoutes from './housekeeping.routes';
import inventoryRoutes from './inventory.routes';
import analyticsRoutes from './analytics.routes';
import aiRoutes from './ai.routes';
import guestRoutes from './guest.routes';

const router = Router();

// Health check
router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/bookings', bookingRoutes);
router.use('/housekeeping', housekeepingRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai', aiRoutes);
router.use('/guests', guestRoutes);

// Rooms endpoint
router.get(
    '/rooms',
    authenticate,
    injectHotelId,
    asyncHandler(async (req: Request, res: Response) => {
        const hotelId = req.hotelId!;
        const { status, roomTypeId, page = '1', pageSize = '50' } = req.query;

        const where: any = { hotel_id: hotelId, is_active: true };
        if (status) where.status = status;
        if (roomTypeId) where.room_type_id = roomTypeId;

        const [rooms, total] = await Promise.all([
            prisma.room.findMany({
                where,
                include: { room_type: true },
                orderBy: { room_number: 'asc' },
                skip: (parseInt(page as string, 10) - 1) * parseInt(pageSize as string, 10),
                take: parseInt(pageSize as string, 10),
            }),
            prisma.room.count({ where }),
        ]);

        const response: ApiResponse = {
            success: true,
            data: rooms.map((r) => ({
                id: r.id,
                roomNumber: r.room_number,
                floor: r.floor,
                status: r.status,
                roomType: {
                    id: r.room_type.id,
                    name: r.room_type.name,
                    baseRate: typeof r.room_type.base_rate === 'object' && 'toNumber' in r.room_type.base_rate ? r.room_type.base_rate.toNumber() : Number(r.room_type.base_rate),
                },
            })),
            meta: {
                page: parseInt(page as string, 10),
                pageSize: parseInt(pageSize as string, 10),
                total,
                totalPages: Math.ceil(total / parseInt(pageSize as string, 10)),
            },
        };

        res.json(response);
    })
);

// Room types endpoint
router.get(
    '/room-types',
    authenticate,
    injectHotelId,
    asyncHandler(async (req: Request, res: Response) => {
        const hotelId = req.hotelId!;

        const roomTypes = await prisma.roomType.findMany({
            where: { hotel_id: hotelId, is_active: true },
            orderBy: { base_rate: 'asc' },
        });

        const response: ApiResponse = {
            success: true,
            data: roomTypes.map((rt) => ({
                id: rt.id,
                name: rt.name,
                description: rt.description,
                baseRate: typeof rt.base_rate === 'object' && 'toNumber' in rt.base_rate ? rt.base_rate.toNumber() : Number(rt.base_rate),
                maxOccupancy: rt.max_occupancy,
                bedType: rt.bed_type,
                amenities: rt.amenities,
            })),
        };

        res.json(response);
    })
);

export default router;
