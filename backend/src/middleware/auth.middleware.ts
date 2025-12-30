import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils';
import { UnauthorizedError } from './error.middleware';
import { prisma } from '../config';

/**
 * Authentication middleware that validates JWT tokens
 * Extracts user info and hotel ID from token and attaches to request
 * Also validates that the user still exists in the database (prevents stale tokens)
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError('No token provided');
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        try {
            const payload = verifyToken(token);

            // CRITICAL: Verify user still exists (prevents stale token issues after reseed)
            const userExists = await prisma.user.findUnique({
                where: { id: payload.userId },
                select: { id: true }
            });

            if (!userExists) {
                throw new UnauthorizedError('Session expired. Please log in again.');
            }

            req.user = payload;
            req.hotelId = payload.hotelId;
            next();
        } catch (error) {
            if (error instanceof UnauthorizedError) {
                throw error;
            }
            if (error instanceof Error && error.name === 'TokenExpiredError') {
                throw new UnauthorizedError('Token expired');
            }
            throw new UnauthorizedError('Invalid token');
        }
    } catch (error) {
        next(error);
    }
}

/**
 * Optional authentication - doesn't fail if no token, but sets user if valid token exists
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
    try {
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            try {
                const payload = verifyToken(token);
                req.user = payload;
                req.hotelId = payload.hotelId;
            } catch {
                // Token invalid, continue without user
            }
        }
        next();
    } catch (error) {
        next(error);
    }
}
