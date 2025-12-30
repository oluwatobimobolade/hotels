import { Router } from 'express';
import {
    createBooking,
    listBookings,
    getBooking,
    allocateRoom,
    checkIn,
    cancelBooking,
} from '../../controllers';
import {
    authenticate,
    rbac,
    validateBody,
    validateParams,
    validateQuery,
    injectHotelId,
} from '../../middleware';
import {
    createBookingSchema,
    allocateRoomSchema,
    cancelBookingSchema,
    bookingQuerySchema,
    idParamSchema,
} from '../../schemas';

const router = Router();

// All routes require authentication and hotel isolation
router.use(authenticate, injectHotelId);

// Create booking - Front desk and above
router.post(
    '/',
    rbac(['ADMIN', 'MANAGER', 'FRONT_DESK']),
    validateBody(createBookingSchema),
    createBooking
);

// List bookings
router.get(
    '/',
    validateQuery(bookingQuerySchema),
    listBookings
);

// Get single booking
router.get(
    '/:id',
    validateParams(idParamSchema),
    getBooking
);

// Allocate room to booking
router.patch(
    '/:id/allocate',
    rbac(['ADMIN', 'MANAGER', 'FRONT_DESK']),
    validateParams(idParamSchema),
    validateBody(allocateRoomSchema),
    allocateRoom
);

// Check in guest
router.patch(
    '/:id/checkin',
    rbac(['ADMIN', 'MANAGER', 'FRONT_DESK']),
    validateParams(idParamSchema),
    checkIn
);

// Cancel booking
router.patch(
    '/:id/cancel',
    rbac(['ADMIN', 'MANAGER', 'FRONT_DESK']),
    validateParams(idParamSchema),
    validateBody(cancelBookingSchema),
    cancelBooking
);

export default router;

