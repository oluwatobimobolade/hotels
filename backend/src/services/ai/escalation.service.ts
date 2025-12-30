import { prisma } from '../../config';
import { v4 as uuidv4 } from 'uuid';
import { geminiClient } from './gemini.client';
import type { AIResponseSchema } from '../../types';

interface EscalationResult {
    requiresHuman: boolean;
    reasons: string[];
    priority: 'low' | 'medium' | 'high' | 'critical';
    suggestedAssignee?: string;
}

/**
 * Escalation Service
 * 
 * Detects when AI responses need human review and manages escalation workflow
 */
export class EscalationService {
    /**
     * Evaluate if a response requires escalation
     */
    evaluateEscalation(
        response: AIResponseSchema,
        guestContext: {
            isVip: boolean;
            hasPreviousComplaints: boolean;
            bookingValue: number;
        }
    ): EscalationResult {
        const reasons: string[] = [];
        let priority: EscalationResult['priority'] = 'low';

        // Check confidence threshold
        if (response.confidence < 0.6) {
            reasons.push(`Low confidence score: ${response.confidence.toFixed(2)}`);
            priority = 'medium';
        }

        if (response.confidence < 0.4) {
            priority = 'high';
        }

        // Check explicit escalation flag
        if (response.escalate) {
            reasons.push('AI flagged for escalation');
            if (priority === 'low') priority = 'medium';
        }

        // VIP guest escalation
        if (guestContext.isVip && (response.escalate || response.confidence < 0.7)) {
            reasons.push('VIP guest requires priority handling');
            priority = priority === 'low' ? 'high' : 'critical';
        }

        // High value booking
        if (guestContext.bookingValue > 1000 && response.escalate) {
            reasons.push(`High value booking: $${guestContext.bookingValue}`);
            if (priority !== 'critical') priority = 'high';
        }

        // Previous complaints
        if (guestContext.hasPreviousComplaints && response.confidence < 0.7) {
            reasons.push('Guest has history of complaints');
            if (priority === 'low') priority = 'medium';
        }

        // Check metadata for specific escalation triggers
        const metadata = response.metadata as Record<string, unknown> | undefined;
        if (metadata) {
            if (metadata.sentiment === 'negative') {
                reasons.push('Negative sentiment detected');
                if (priority === 'low') priority = 'medium';
            }

            if (metadata.urgency === 'critical') {
                reasons.push('Critical urgency level');
                priority = 'critical';
            }

            if (Array.isArray(metadata.escalationReasons)) {
                reasons.push(...(metadata.escalationReasons as string[]));
            }
        }

        return {
            requiresHuman: reasons.length > 0,
            reasons,
            priority,
        };
    }

    /**
     * Create an escalation record in the database
     */
    async createEscalation(
        conversationId: string,
        messageId: string,
        escalationResult: EscalationResult,
        hotelId: string
    ): Promise<void> {
        // Update conversation to require human
        await prisma.aIConversation.update({
            where: { id: conversationId },
            data: {
                requires_human: true,
                escalated_at: new Date(),
                metadata: JSON.stringify({
                    escalationReasons: escalationResult.reasons,
                    escalationPriority: escalationResult.priority,
                }),
            },
        });

        // Update message with escalation info
        await prisma.aIMessage.update({
            where: { id: messageId },
            data: {
                escalate: true,
                requires_human: true,
                metadata: JSON.stringify({
                    escalationReasons: escalationResult.reasons,
                    escalationPriority: escalationResult.priority,
                }),
            },
        });

        // Create an audit log entry
        await prisma.auditLog.create({
            data: {
                id: uuidv4(),
                hotel_id: hotelId,
                action: 'AI_ESCALATION',
                entity_type: 'AIConversation',
                entity_id: conversationId,
                new_values: JSON.stringify({
                    messageId,
                    reasons: escalationResult.reasons,
                    priority: escalationResult.priority,
                }),
            },
        });
    }

    /**
     * Get pending escalations for a hotel
     */
    async getPendingEscalations(hotelId: string, page: number = 1, pageSize: number = 20) {
        const [conversations, total] = await Promise.all([
            prisma.aIConversation.findMany({
                where: {
                    hotel_id: hotelId,
                    requires_human: true,
                    resolved_at: null,
                },
                include: {
                    guest: {
                        select: {
                            id: true,
                            email: true,
                            first_name: true,
                            last_name: true,
                            is_vip: true,
                        },
                    },
                    messages: {
                        where: { requires_human: true },
                        orderBy: { created_at: 'desc' },
                        take: 1,
                    },
                },
                orderBy: { escalated_at: 'desc' },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.aIConversation.count({
                where: {
                    hotel_id: hotelId,
                    requires_human: true,
                    resolved_at: null,
                },
            }),
        ]);

        return {
            escalations: conversations.map((conv) => {
                const lastMessage = conv.messages[0];
                const metadata = conv.metadata as Record<string, unknown> | null;

                return {
                    id: conv.id,
                    guest: conv.guest
                        ? {
                            id: conv.guest.id,
                            name: `${conv.guest.first_name} ${conv.guest.last_name}`,
                            email: conv.guest.email,
                            isVip: conv.guest.is_vip,
                        }
                        : null,
                    context: conv.context,
                    escalatedAt: conv.escalated_at?.toISOString(),
                    priority: metadata?.escalationPriority || 'medium',
                    reasons: (metadata?.escalationReasons as string[]) || [],
                    lastMessage: lastMessage?.content || null,
                };
            }),
            total,
        };
    }

    /**
     * Resolve an escalation
     */
    async resolveEscalation(
        conversationId: string,
        hotelId: string,
        userId: string,
        resolution: string
    ): Promise<void> {
        await prisma.$transaction([
            prisma.aIConversation.update({
                where: {
                    id: conversationId,
                    hotel_id: hotelId,
                },
                data: {
                    requires_human: false,
                    resolved_at: new Date(),
                    status: 'resolved',
                },
            }),
            prisma.auditLog.create({
                data: {
                    id: uuidv4(),
                    hotel_id: hotelId,
                    user_id: userId,
                    action: 'ESCALATION_RESOLVED',
                    entity_type: 'AIConversation',
                    entity_id: conversationId,
                    new_values: JSON.stringify({ resolution }),
                },
            }),
        ]);
    }
}

export const escalationService = new EscalationService();
