import { Request, Response } from 'express';
import { prisma } from '../config';
import { asyncHandler, NotFoundError } from '../middleware';
import { generateToken, hashPassword, verifyPassword } from '../utils';
import { loginSchema, registerSchema } from '../schemas';
import type { LoginInput, RegisterInput } from '../schemas';
import type { ApiResponse } from '../types';

/**
 * POST /api/v1/auth/login
 * Authenticate user and return JWT token
 *
 * Example Request:
 * POST /api/v1/auth/login
 * Content-Type: application/json
 * {
 *   "email": "admin@hotel.com",
 *   "password": "password123"
 * }
 *
 * Example Response:
 * {
 *   "success": true,
 *   "data": {
 *     "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
 *     "user": {
 *       "id": "uuid",
 *       "email": "admin@hotel.com",
 *       "firstName": "Admin",
 *       "lastName": "User",
 *       "role": "ADMIN",
 *       "hotelId": "uuid",
 *       "hotelName": "Grand Plaza Hotel"
 *     }
 *   }
 * }
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as LoginInput;

    const user = await prisma.user.findFirst({
        where: { email, is_active: true },
        include: {
            hotel: {
                select: { id: true, name: true },
            },
        },
    });

    if (!user) {
        throw new NotFoundError('User');
    }

    const isValidPassword = await verifyPassword(password, user.password_hash);
    if (!isValidPassword) {
        throw new NotFoundError('User'); // Don't reveal if email exists
    }

    // Update last login
    await prisma.user.update({
        where: { id: user.id },
        data: { last_login: new Date() },
    });

    const token = generateToken({
        userId: user.id,
        hotelId: user.hotel_id,
        email: user.email,
        role: user.role,
    });

    const response: ApiResponse = {
        success: true,
        data: {
            token,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role,
                hotelId: user.hotel_id,
                hotelName: user.hotel.name,
            },
        },
    };

    res.json(response);
});

/**
 * POST /api/v1/auth/register
 * Register new user (admin only)
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as RegisterInput;

    // Verify hotel exists
    const hotel = await prisma.hotel.findUnique({
        where: { id: input.hotelId },
    });

    if (!hotel) {
        throw new NotFoundError('Hotel');
    }

    // Hash password
    const passwordHash = await hashPassword(input.password);

    const user = await prisma.user.create({
        data: {
            hotel_id: input.hotelId,
            email: input.email,
            password_hash: passwordHash,
            first_name: input.firstName,
            last_name: input.lastName,
            role: input.role || 'FRONT_DESK',
        },
        include: {
            hotel: {
                select: { id: true, name: true },
            },
        },
    });

    const response: ApiResponse = {
        success: true,
        data: {
            user: {
                id: user.id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role,
                hotelId: user.hotel_id,
                hotelName: user.hotel.name,
            },
        },
    };

    res.status(201).json(response);
});

/**
 * GET /api/v1/auth/me
 * Get current user profile
 */
export const getProfile = asyncHandler(async (req: Request, res: Response) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        include: {
            hotel: {
                select: { id: true, name: true, timezone: true, currency: true },
            },
        },
    });

    if (!user) {
        throw new NotFoundError('User');
    }

    const response: ApiResponse = {
        success: true,
        data: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role,
            hotel: {
                id: user.hotel.id,
                name: user.hotel.name,
                timezone: user.hotel.timezone,
                currency: user.hotel.currency,
            },
            lastLogin: user.last_login?.toISOString() || null,
        },
    };

    res.json(response);
});
