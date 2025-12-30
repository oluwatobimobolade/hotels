import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from './error.middleware';

/**
 * User role type (string-based for SQLite compatibility)
 */
export type UserRole = 'ADMIN' | 'MANAGER' | 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE';

/**
 * Role hierarchy for permission checking
 * Higher roles include permissions of lower roles
 */
const ROLE_HIERARCHY: Record<UserRole, number> = {
    'ADMIN': 100,
    'MANAGER': 80,
    'FRONT_DESK': 60,
    'HOUSEKEEPING': 40,
    'MAINTENANCE': 40,
};

/**
 * Role-Based Access Control middleware generator
 * 
 * Usage:
 *   router.get('/admin-only', rbac(['ADMIN']), handler)
 *   router.get('/managers-up', rbac(['ADMIN', 'MANAGER']), handler)
 *   router.get('/any-staff', rbac(), handler) // Any authenticated user
 * 
 * @param allowedRoles - Array of roles allowed to access the route (empty = any authenticated)
 */
export function rbac(allowedRoles: UserRole[] = []) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            if (!req.user) {
                throw new UnauthorizedError('Authentication required');
            }

            // If no specific roles required, any authenticated user is allowed
            if (allowedRoles.length === 0) {
                return next();
            }

            // Check if user's role is in allowed roles
            if (!allowedRoles.includes(req.user.role as UserRole)) {
                throw new ForbiddenError(
                    `Access denied. Required roles: ${allowedRoles.join(', ')}`
                );
            }

            next();
        } catch (error) {
            next(error);
        }
    };
}

/**
 * Minimum role level middleware
 * Allows users at or above a specified role level
 * 
 * Usage:
 *   router.get('/manager-and-up', minRole('MANAGER'), handler)
 */
export function minRole(minimumRole: UserRole) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            if (!req.user) {
                throw new UnauthorizedError('Authentication required');
            }

            const userLevel = ROLE_HIERARCHY[req.user.role as UserRole] || 0;
            const requiredLevel = ROLE_HIERARCHY[minimumRole];

            if (userLevel < requiredLevel) {
                throw new ForbiddenError(
                    `Access denied. Minimum role required: ${minimumRole}`
                );
            }

            next();
        } catch (error) {
            next(error);
        }
    };
}

/**
 * Admin-only shortcut middleware
 */
export function adminOnly(req: Request, res: Response, next: NextFunction): void {
    return rbac(['ADMIN'])(req, res, next);
}

/**
 * Manager and above shortcut middleware
 */
export function managerAndAbove(req: Request, res: Response, next: NextFunction): void {
    return rbac(['ADMIN', 'MANAGER'])(req, res, next);
}

