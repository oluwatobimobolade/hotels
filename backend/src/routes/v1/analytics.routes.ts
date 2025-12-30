import { Router } from 'express';
import {
    getOccupancyMetrics,
    getOccupancySummary,
    getHousekeepingMetrics,
} from '../../controllers';
import { authenticate, rbac, injectHotelId } from '../../middleware';

const router = Router();

router.use(authenticate, injectHotelId);
router.use(rbac(['ADMIN', 'MANAGER']));

router.post('/occupancy', getOccupancyMetrics);
router.post('/occupancy/summary', getOccupancySummary);
router.post('/housekeeping', getHousekeepingMetrics);

export default router;

