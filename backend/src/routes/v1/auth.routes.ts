import { Router } from 'express';
import { login, register, getProfile } from '../../controllers';
import { authenticate, validateBody, rbac } from '../../middleware';
import { loginSchema, registerSchema } from '../../schemas';

const router = Router();

// Public routes
router.post('/login', validateBody(loginSchema), login);

// Protected routes
router.post(
    '/register',
    authenticate,
    rbac(['ADMIN']),
    validateBody(registerSchema),
    register
);

router.get('/me', authenticate, getProfile);

export default router;

