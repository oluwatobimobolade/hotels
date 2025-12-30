import { groqClient, GROQ_MODELS } from '../../config';
import { withRetry, geminiRetryOptions } from '../../utils';
import { PROMPT_CONFIGS, type PromptScenario } from './prompts';
import type { AIResponseSchema } from '../../types';

/**
 * Token budget guidance for Grok
 */
const TOKEN_BUDGETS = {
    AUTO_REPLY: { maxInput: 1500, maxOutput: 1024 },
    TRANSLATION: { maxInput: 3000, maxOutput: 2048 },
    SENTIMENT: { maxInput: 1000, maxOutput: 512 },
    UPSELL: { maxInput: 1500, maxOutput: 1024 },
    TEMPLATE: { maxInput: 1500, maxOutput: 2048 },
};

const CONFIDENCE_THRESHOLD = 0.6;

interface GrokClientOptions {
    scenario: PromptScenario;
    variables: Record<string, string>;
}

interface GrokResponse {
    response: AIResponseSchema;
    usage: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
    };
    latencyMs: number;
    model: string;
}

/**
 * Groq AI Client
 * 
 * Provides a unified interface for Groq AI interactions with:
 * - Retry logic with exponential backoff
 * - Token budget tracking
 * - Confidence scoring and escalation detection
 * - Response validation
 */
export class GroqClient {
    /**
     * Generate AI response for a given scenario
     */
    async generate(options: GrokClientOptions): Promise<GrokResponse> {
        const { scenario, variables } = options;
        const config = PROMPT_CONFIGS[scenario];
        const startTime = Date.now();

        // Build the user prompt by replacing variables
        let userPrompt = config.userPrompt;
        for (const [key, value] of Object.entries(variables)) {
            userPrompt = userPrompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
        }

        // Execute with retry
        const result = await withRetry(async () => {
            const completion = await groqClient.chat.completions.create({
                model: GROQ_MODELS.PRIMARY,
                messages: [
                    {
                        role: 'system',
                        content: config.systemPrompt + '\n\nYou MUST respond with valid JSON matching this schema: { "content": string, "confidence": number (0-1), "escalate": boolean, "requiresHuman": boolean, "suggestedActions": string[], "metadata": object }',
                    },
                    {
                        role: 'user',
                        content: userPrompt,
                    },
                ],
                temperature: config.temperature,
                max_tokens: config.maxOutputTokens,
            });
            return completion;
        }, geminiRetryOptions);

        const latencyMs = Date.now() - startTime;

        // Parse response
        const responseText = result.choices[0]?.message?.content || '';
        let parsedResponse: AIResponseSchema;

        try {
            // Extract JSON from the response (handle markdown code blocks)
            const jsonMatch = responseText.match(/```json\n?([\s\S]*?)\n?```/) ||
                responseText.match(/\{[\s\S]*\}/);
            const jsonString = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : responseText;
            parsedResponse = JSON.parse(jsonString);
        } catch (error) {
            // If parsing fails, create a fallback response
            parsedResponse = {
                content: responseText,
                confidence: 0.7,
                escalate: false,
                requiresHuman: false,
                metadata: { parseError: true },
            };
        }

        // Apply low confidence escalation logic
        parsedResponse.requiresHuman = this.shouldRequireHuman(parsedResponse);

        // Get token usage
        const usage = {
            inputTokens: result.usage?.prompt_tokens || 0,
            outputTokens: result.usage?.completion_tokens || 0,
            totalTokens: result.usage?.total_tokens || 0,
        };

        return {
            response: parsedResponse,
            usage,
            latencyMs,
            model: GROQ_MODELS.PRIMARY,
        };
    }

    /**
     * Determine if a response requires human review
     */
    private shouldRequireHuman(response: AIResponseSchema): boolean {
        if (response.escalate) {
            return true;
        }
        if (response.confidence < CONFIDENCE_THRESHOLD) {
            return true;
        }
        return false;
    }

    /**
     * Generate auto-reply for guest message
     */
    async autoReply(message: string, context: string = ''): Promise<GrokResponse> {
        return this.generate({
            scenario: 'AUTO_REPLY',
            variables: { message, context },
        });
    }

    /**
     * Translate text to target language
     */
    async translate(text: string, targetLanguage: string): Promise<GrokResponse> {
        return this.generate({
            scenario: 'TRANSLATION',
            variables: { text, targetLanguage },
        });
    }

    /**
     * Analyze sentiment and escalation needs
     */
    async analyzeSentiment(
        message: string,
        isVip: boolean = false,
        bookingStatus: string = 'unknown'
    ): Promise<GrokResponse> {
        return this.generate({
            scenario: 'SENTIMENT',
            variables: {
                message,
                isVip: isVip.toString(),
                bookingStatus,
            },
        });
    }

    /**
     * Generate upsell suggestions
     */
    async suggestUpsells(guestProfile: {
        guestName: string;
        isVip: boolean;
        loyaltyPoints: number;
        previousStays: number;
        roomType: string;
        checkIn: string;
        checkOut: string;
        specialRequests?: string;
        purpose?: string;
    }): Promise<GrokResponse> {
        return this.generate({
            scenario: 'UPSELL',
            variables: {
                guestName: guestProfile.guestName,
                isVip: guestProfile.isVip.toString(),
                loyaltyPoints: guestProfile.loyaltyPoints.toString(),
                previousStays: guestProfile.previousStays.toString(),
                roomType: guestProfile.roomType,
                checkIn: guestProfile.checkIn,
                checkOut: guestProfile.checkOut,
                specialRequests: guestProfile.specialRequests || 'None',
                purpose: guestProfile.purpose || 'Not specified',
            },
        });
    }

    /**
     * Generate message template
     */
    async generateTemplate(
        templateType: string,
        guestName: string,
        bookingNumber: string,
        details: string,
        additionalContext: string = ''
    ): Promise<GrokResponse> {
        return this.generate({
            scenario: 'TEMPLATE',
            variables: {
                templateType,
                guestName,
                bookingNumber,
                details,
                additionalContext,
            },
        });
    }

    /**
     * Estimate tokens for a given text
     */
    estimateTokens(text: string): number {
        return Math.ceil(text.length / 4);
    }

    /**
     * Check if request is within budget
     */
    isWithinBudget(scenario: PromptScenario, inputText: string): boolean {
        const budget = TOKEN_BUDGETS[scenario];
        const estimatedTokens = this.estimateTokens(inputText);
        return estimatedTokens <= budget.maxInput;
    }
}

export const groqAIClient = new GroqClient();
