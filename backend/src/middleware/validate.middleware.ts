import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Request validation middleware factory
 * Validates request body, query, and/or params against Zod schemas
 * 
 * Usage:
 *   router.post('/users', validate({ body: createUserSchema }), createUser);
 *   router.get('/users/:id', validate({ params: idSchema, query: paginationSchema }), getUser);
 */
interface ValidationSchemas {
    body?: ZodSchema;
    query?: ZodSchema;
    params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
        try {
            // Validate body
            if (schemas.body) {
                req.body = await schemas.body.parseAsync(req.body);
            }

            // Validate query parameters
            if (schemas.query) {
                req.query = await schemas.query.parseAsync(req.query);
            }

            // Validate URL parameters
            if (schemas.params) {
                req.params = await schemas.params.parseAsync(req.params);
            }

            next();
        } catch (error) {
            if (error instanceof ZodError) {
                next(error);
            } else {
                next(error);
            }
        }
    };
}

/**
 * Shortcut for body-only validation
 */
export function validateBody(schema: ZodSchema) {
    return validate({ body: schema });
}

/**
 * Shortcut for query-only validation
 */
export function validateQuery(schema: ZodSchema) {
    return validate({ query: schema });
}

/**
 * Shortcut for params-only validation
 */
export function validateParams(schema: ZodSchema) {
    return validate({ params: schema });
}
