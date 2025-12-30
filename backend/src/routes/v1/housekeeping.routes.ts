import { Router } from 'express';
import { createTask, listTasks, updateTaskStatus } from '../../controllers';
import { authenticate, rbac, injectHotelId } from '../../middleware';

const router = Router();

router.use(authenticate, injectHotelId);

router.post(
    '/tasks',
    rbac(['ADMIN', 'MANAGER', 'HOUSEKEEPING']),
    createTask
);

router.get('/tasks', listTasks);

router.patch(
    '/tasks/:id/status',
    rbac(['ADMIN', 'MANAGER', 'HOUSEKEEPING']),
    updateTaskStatus
);

export default router;

