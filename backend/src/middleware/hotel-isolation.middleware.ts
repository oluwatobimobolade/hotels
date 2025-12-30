import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from './error.middleware';

/**
 * Hotel Isolation Middleware
 * Ensures users can only access resources belonging to their hotel
 * 
 * This middleware should be applied after authentication
 * It verifies that any hotelId in the request matches the user's hotelId from JWT
 */
export function enforceHotelIsolation(req: Request, _res: Response, next: NextFunction): void {
    try {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const userHotelId = req.user.hotelId;

        // Check hotelId in params
        if (req.params.hotelId && req.params.hotelId !== userHotelId) {
            throw new ForbiddenError('Access denied: Cannot access resources from another hotel');
        }

        // Check hotelId in query
        if (req.query.hotelId && req.query.hotelId !== userHotelId) {
            throw new ForbiddenError('Access denied: Cannot access resources from another hotel');
        }

        // Check hotelId in body
        if (req.body?.hotelId && req.body.hotelId !== userHotelId) {
            throw new ForbiddenError('Access denied: Cannot access resources from another hotel');
        }

        // Set hotelId on request for use in controllers
        req.hotelId = userHotelId;

        next();
    } catch (error) {
        next(error);
    }
}

/**
 * Injects hotel ID from JWT into request body/query
 * Useful for operations that implicitly use the user's hotel
 */
export function injectHotelId(req: Request, _res: Response, next: NextFunction): void {
    try {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        // Inject hotelId into body if it's a POST/PUT/PATCH request
        if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
            req.body.hotelId = req.user.hotelId;
        }

        // Always set on request object
        req.hotelId = req.user.hotelId;

        next();
    } catch (error) {
        next(error);
    }
}
