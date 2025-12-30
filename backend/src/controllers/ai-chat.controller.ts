import { Request, Response } from 'express';
import { prisma } from '../config';
import { v4 as uuidv4 } from 'uuid';
import { groqAIClient, escalationService } from '../services/ai';
import { asyncHandler, NotFoundError } from '../middleware';
import type { ApiResponse } from '../types';

/**
 * POST /api/v1/ai/chat
 * AI-powered guest chat endpoint
 *
 * Example Request:
 * POST /api/v1/ai/chat
 * Authorization: Bearer <token>
 * Content-Type: application/json
 * {
 *   "message": "I need a wake-up call at 7 AM tomorrow",
 *   "conversationId": null,
 *   "guestId": "uuid-optional"
 * }
 *
 * Example Response:
 * {
 *   "success": true,
 *   "data": {
 *     "conversationId": "uuid",
 *     "messageId": "uuid",
 *     "response": {
 *       "content": "I'd be happy to arrange a wake-up call for you at 7:00 AM tomorrow. Is there anything else you'd like to request?",
 *       "confidence": 0.95,
 *       "escalate": false,
 *       "requiresHuman": false,
 *       "suggestedActions": ["Schedule wake-up call", "Offer breakfast options"]
 *     },
 *     "usage": {
 *       "inputTokens": 150,
 *       "outputTokens": 85,
 *       "totalTokens": 235
 *     },
 *     "latencyMs": 456
 *   }
 * }
 */
export const chat = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const userId = req.user?.userId;
    const { message, conversationId, guestId } = req.body;

    // Validate user exists (in case JWT token is stale after DB reseed)
    let validUserId: string | null = null;
    if (userId) {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user) {
            validUserId = userId;
        }
    }

    // Get or create conversation
    let conversation;
    if (conversationId) {
        conversation = await prisma.aIConversation.findFirst({
            where: { id: conversationId, hotel_id: hotelId },
            include: {
                messages: {
                    orderBy: { created_at: 'desc' },
                    take: 10,
                },
                guest: true,
            },
        });

        if (!conversation) {
            throw new NotFoundError('Conversation');
        }
    } else {
        conversation = await prisma.aIConversation.create({
            data: {
                id: uuidv4(),
                hotel_id: hotelId,
                guest_id: guestId || null,
                user_id: validUserId,
                context: 'guest_inquiry',
                status: 'active',
            },
            include: {
                messages: true,
                guest: true,
            },
        });
    }

    // Build context from previous messages
    const context = conversation.messages
        .reverse()
        .map((m) => `${m.role}: ${m.content}`)
        .join('\n');

    // Save user message
    const userMessage = await prisma.aIMessage.create({
        data: {
            id: uuidv4(),
            conversation_id: conversation.id,
            role: 'USER',
            content: message,
        },
    });

    // Generate AI response with fallback handling
    let aiResult;
    let aiError = false;

    try {
        aiResult = await groqAIClient.autoReply(message, context);
    } catch (error: any) {
        console.error('Gemini API Error:', error.message || error);
        aiError = true;

        // Create fallback response when AI is unavailable
        aiResult = {
            response: {
                content: `I apologize, but I'm currently experiencing technical difficulties connecting to my AI services. Your message has been received and will be reviewed by our staff shortly.\n\nIn the meantime, for immediate assistance:\n- 📞 Call our front desk\n- 💬 Visit our reception desk\n- ✉️ Email us at support@hotel.com\n\nThank you for your patience!`,
                confidence: 0,
                escalate: true,
                requiresHuman: true,
                suggestedActions: ['Contact front desk', 'Review manually'],
                metadata: { error: true, errorType: error.status || 'unknown' }
            },
            usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
            latencyMs: 0,
            model: 'fallback'
        };
    }

    // Evaluate escalation
    const escalationResult = escalationService.evaluateEscalation(
        aiResult.response,
        {
            isVip: conversation.guest?.is_vip || false,
            hasPreviousComplaints: false, // Would check history
            bookingValue: 0, // Would look up booking
        }
    );

    // Save AI response
    const aiMessage = await prisma.aIMessage.create({
        data: {
            id: uuidv4(),
            conversation_id: conversation.id,
            role: 'ASSISTANT',
            content: aiResult.response.content,
            confidence: aiResult.response.confidence,
            escalate: aiResult.response.escalate,
            requires_human: escalationResult.requiresHuman || aiError,
            token_count: aiResult.usage.totalTokens,
            model_used: aiResult.model,
            latency_ms: aiResult.latencyMs,
            metadata: JSON.stringify(aiResult.response.metadata || {}),
        },
    });

    // Handle escalation if needed
    if (escalationResult.requiresHuman || aiError) {
        await escalationService.createEscalation(
            conversation.id,
            aiMessage.id,
            escalationResult,
            hotelId
        );
    }

    const response: ApiResponse = {
        success: true,
        data: {
            conversationId: conversation.id,
            messageId: aiMessage.id,
            response: {
                content: aiResult.response.content,
                confidence: aiResult.response.confidence,
                escalate: aiResult.response.escalate,
                requiresHuman: escalationResult.requiresHuman || aiError,
                suggestedActions: aiResult.response.suggestedActions,
                escalationReasons: escalationResult.requiresHuman
                    ? escalationResult.reasons
                    : undefined,
            },
            usage: aiResult.usage,
            latencyMs: aiResult.latencyMs,
        },
    };

    res.json(response);
});

/**
 * POST /api/v1/ai/translate
 * Translate text using AI
 */
export const translate = asyncHandler(async (req: Request, res: Response) => {
    const { text, targetLanguage } = req.body;

    const result = await groqAIClient.translate(text, targetLanguage);

    const response: ApiResponse = {
        success: true,
        data: {
            translation: result.response.content,
            confidence: result.response.confidence,
            metadata: result.response.metadata,
            usage: result.usage,
            latencyMs: result.latencyMs,
        },
    };

    res.json(response);
});

/**
 * POST /api/v1/ai/sentiment
 * Analyze message sentiment
 */
export const analyzeSentiment = asyncHandler(async (req: Request, res: Response) => {
    const { message, isVip = false, bookingStatus = 'unknown' } = req.body;

    const result = await groqAIClient.analyzeSentiment(message, isVip, bookingStatus);

    const response: ApiResponse = {
        success: true,
        data: {
            analysis: result.response.content,
            confidence: result.response.confidence,
            escalate: result.response.escalate,
            metadata: result.response.metadata,
            latencyMs: result.latencyMs,
        },
    };

    res.json(response);
});

/**
 * POST /api/v1/ai/upsell
 * Generate upsell suggestions for a guest
 */
export const suggestUpsells = asyncHandler(async (req: Request, res: Response) => {
    const guestProfile = req.body;

    const result = await groqAIClient.suggestUpsells(guestProfile);

    const response: ApiResponse = {
        success: true,
        data: {
            suggestion: result.response.content,
            confidence: result.response.confidence,
            suggestedActions: result.response.suggestedActions,
            metadata: result.response.metadata,
            latencyMs: result.latencyMs,
        },
    };

    res.json(response);
});

/**
 * GET /api/v1/ai/escalations
 * Get pending escalations
 */
export const getEscalations = asyncHandler(async (req: Request, res: Response) => {
    const hotelId = req.hotelId!;
    const { page = '1', pageSize = '20' } = req.query;

    const { escalations, total } = await escalationService.getPendingEscalations(
        hotelId,
        parseInt(page as string, 10),
        parseInt(pageSize as string, 10)
    );

    const response: ApiResponse = {
        success: true,
        data: escalations,
        meta: {
            page: parseInt(page as string, 10),
            pageSize: parseInt(pageSize as string, 10),
            total,
            totalPages: Math.ceil(total / parseInt(pageSize as string, 10)),
        },
    };

    res.json(response);
});

/**
 * POST /api/v1/ai/escalations/:id/resolve
 * Resolve an escalation
 */
export const resolveEscalation = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { resolution } = req.body;
    const hotelId = req.hotelId!;
    const userId = req.user!.userId;

    await escalationService.resolveEscalation(id, hotelId, userId, resolution);

    const response: ApiResponse = {
        success: true,
        data: { message: 'Escalation resolved' },
    };

    res.json(response);
});
