import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { env } from '../config';

// Custom error class
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number, code: string = 'ERROR') {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

// Common error types
export class NotFoundError extends AppError {
    constructor(resource: string = 'Resource') {
        super(`${resource} not found`, 404, 'NOT_FOUND');
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = 'Unauthorized') {
        super(message, 401, 'UNAUTHORIZED');
    }
}

export class ForbiddenError extends AppError {
    constructor(message: string = 'Access forbidden') {
        super(message, 403, 'FORBIDDEN');
    }
}

export class ConflictError extends AppError {
    constructor(message: string = 'Resource conflict') {
        super(message, 409, 'CONFLICT');
    }
}

export class ValidationError extends AppError {
    constructor(message: string = 'Validation failed') {
        super(message, 400, 'VALIDATION_ERROR');
    }
}

// Error response formatter
interface ErrorResponse {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown;
        stack?: string;
    };
}

function formatZodError(error: ZodError): string {
    return error.errors
        .map((e) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
}

function formatPrismaError(error: Prisma.PrismaClientKnownRequestError): {
    statusCode: number;
    code: string;
    message: string;
} {
    switch (error.code) {
        case 'P2002':
            return {
                statusCode: 409,
                code: 'UNIQUE_CONSTRAINT',
                message: `Duplicate value for ${(error.meta?.target as string[])?.join(', ') || 'field'}`,
            };
        case 'P2003':
            return {
                statusCode: 400,
                code: 'FOREIGN_KEY_CONSTRAINT',
                message: 'Related record not found',
            };
        case 'P2025':
            return {
                statusCode: 404,
                code: 'NOT_FOUND',
                message: 'Record not found',
            };
        default:
            return {
                statusCode: 500,
                code: 'DATABASE_ERROR',
                message: 'Database operation failed',
            };
    }
}

// Main error handler middleware
export const errorHandler: ErrorRequestHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    console.error('Error:', err);

    const response: ErrorResponse = {
        success: false,
        error: {
            code: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
        },
    };

    let statusCode = 500;

    // Handle different error types
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        response.error.code = err.code;
        response.error.message = err.message;
    } else if (err instanceof ZodError) {
        statusCode = 400;
        response.error.code = 'VALIDATION_ERROR';
        response.error.message = formatZodError(err);
        response.error.details = err.errors;
    } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
        const prismaError = formatPrismaError(err);
        statusCode = prismaError.statusCode;
        response.error.code = prismaError.code;
        response.error.message = prismaError.message;
    } else if (err instanceof Prisma.PrismaClientValidationError) {
        statusCode = 400;
        response.error.code = 'VALIDATION_ERROR';
        response.error.message = 'Invalid data provided';
    }

    // Include stack trace in development
    if (env.NODE_ENV === 'development') {
        response.error.stack = err.stack;
    }

    res.status(statusCode).json(response);
};

// 404 handler for unknown routes
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
    next(new NotFoundError(`Route ${req.method} ${req.path}`));
}

// Async handler wrapper to catch promise rejections
export function asyncHandler<T>(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) {
    return (req: Request, res: Response, next: NextFunction): void => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
