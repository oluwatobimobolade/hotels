import { Router, Request, Response } from 'express';
import { prisma } from '../../config';
import { authenticate, rbac, asyncHandler, NotFoundError } from '../../middleware';
import type { ApiResponse } from '../../types';

const router = Router();

/**
 * DELETE /api/v1/guests/:id/data
 * GDPR data deletion endpoint
 * Anonymizes guest data while preserving booking history for business records
 */
router.delete(
    '/:id/data',
    authenticate,
    rbac(['ADMIN']),
    asyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;

        const guest = await prisma.guest.findUnique({
            where: { id },
        });

        if (!guest) {
            throw new NotFoundError('Guest');
        }

        // Anonymize rather than delete to preserve booking integrity
        await prisma.guest.update({
            where: { id },
            data: {
                email: `deleted_${id}@anonymized.local`,
                phone: null,
                first_name: 'DELETED',
                last_name: 'USER',
                date_of_birth: null,
                nationality: null,
                id_type: null,
                id_number: null,
                address: null,
                preferences: null,
                gdpr_consent: false,
                marketing_consent: false,
                data_deleted_at: new Date(),
            },
        });

        // Delete AI conversations
        await prisma.aIConversation.deleteMany({
            where: { guest_id: id },
        });

        const response: ApiResponse = {
            success: true,
            data: {
                message: 'Guest data has been anonymized',
                deletedAt: new Date().toISOString(),
            },
        };

        res.json(response);
    })
);

export default router;

