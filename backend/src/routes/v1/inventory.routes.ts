import { Router } from 'express';
import { listItems, updateQuantity, getLowStockAlerts } from '../../controllers';
import { authenticate, rbac, injectHotelId } from '../../middleware';

const router = Router();

router.use(authenticate, injectHotelId);

router.get('/', listItems);

router.get('/alerts', getLowStockAlerts);

router.patch(
    '/:id/quantity',
    rbac(['ADMIN', 'MANAGER', 'HOUSEKEEPING']),
    updateQuantity
);

export default router;

