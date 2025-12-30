import { Router } from 'express';
import {
    chat,
    translate,
    analyzeSentiment,
    suggestUpsells,
    getEscalations,
    resolveEscalation,
} from '../../controllers';
import { authenticate, rbac, injectHotelId } from '../../middleware';

const router = Router();

router.use(authenticate, injectHotelId);

// AI chat - all authenticated users
router.post('/chat', chat);

// Translation
router.post('/translate', translate);

// Sentiment analysis
router.post('/sentiment', analyzeSentiment);

// Upsell suggestions
router.post('/upsell', suggestUpsells);

// Escalations - manager and above
router.get(
    '/escalations',
    rbac(['ADMIN', 'MANAGER']),
    getEscalations
);

router.post(
    '/escalations/:id/resolve',
    rbac(['ADMIN', 'MANAGER']),
    resolveEscalation
);

export default router;

