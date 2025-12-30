import { getGeminiModel, GEMINI_MODELS, GENERATION_CONFIGS } from '../../config';
import { GenerativeModel } from '@google/generative-ai';
import { withRetry, geminiRetryOptions } from '../../utils';
import { PROMPT_CONFIGS, AI_RESPONSE_SCHEMA, type PromptScenario } from './prompts';
import type { AIResponseSchema } from '../../types';

/**
 * Token budget guidance
 * 
 * Gemini pricing (as of 2024):
 * - Input: $0.075 per 1M tokens (gemini-1.5-flash)
 * - Output: $0.30 per 1M tokens (gemini-1.5-flash)
 * 
 * Budget recommendations:
 * - Auto-reply: ~500-1000 tokens input, ~200-500 tokens output
 * - Translation: ~100-2000 tokens input, ~100-2000 tokens output
 * - Sentiment: ~200-500 tokens input, ~100-300 tokens output
 * - Upsell: ~300-800 tokens input, ~200-500 tokens output
 * - Template: ~200-500 tokens input, ~500-1500 tokens output
 */
const TOKEN_BUDGETS = {
    AUTO_REPLY: { maxInput: 1500, maxOutput: 1024 },
    TRANSLATION: { maxInput: 3000, maxOutput: 2048 },
    SENTIMENT: { maxInput: 1000, maxOutput: 512 },
    UPSELL: { maxInput: 1500, maxOutput: 1024 },
    TEMPLATE: { maxInput: 1500, maxOutput: 2048 },
};

/**
 * Low confidence threshold for escalation
 */
const CONFIDENCE_THRESHOLD = 0.6;

interface GeminiClientOptions {
    scenario: PromptScenario;
    variables: Record<string, string>;
    streaming?: boolean;
}

interface GeminiResponse {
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
 * Gemini AI Client
 * 
 * Provides a unified interface for all Gemini AI interactions with:
 * - Retry logic with exponential backoff
 * - Token budget tracking
 * - Confidence scoring and escalation detection
 * - Response validation
 */
export class GeminiClient {
    private model: GenerativeModel | null = null;

    private getModel(): GenerativeModel {
        if (!this.model) {
            try {
                this.model = getGeminiModel(GEMINI_MODELS.PRIMARY);
            } catch (e) {
                console.error("Gemini not configured:", e);
                throw e;
            }
        }
        return this.model;
    }

    /**
     * Generate AI response for a given scenario
     */
    async generate(options: GeminiClientOptions): Promise<GeminiResponse> {
        const { scenario, variables, streaming = false } = options;
        const config = PROMPT_CONFIGS[scenario];
        const startTime = Date.now();

        // Build the user prompt by replacing variables
        let userPrompt = config.userPrompt;
        for (const [key, value] of Object.entries(variables)) {
            userPrompt = userPrompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
        }

        // Prepare generation config
        const generationConfig = {
            temperature: config.temperature,
            maxOutputTokens: config.maxOutputTokens,
            topP: config.topP,
        };

        // Execute with retry
        const result = await withRetry(async () => {
            const chat = this.getModel().startChat({
                history: [
                    {
                        role: 'user',
                        parts: [{ text: config.systemPrompt }],
                    },
                    {
                        role: 'model',
                        parts: [{ text: 'I understand. I will respond with valid JSON matching the specified schema.' }],
                    },
                ],
                generationConfig,
            });

            const response = await chat.sendMessage(userPrompt);
            return response;
        }, geminiRetryOptions);

        const latencyMs = Date.now() - startTime;

        // Parse response
        const responseText = result.response.text();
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
                confidence: 0.3,
                escalate: true,
                requiresHuman: true,
                metadata: { parseError: true },
            };
        }

        // Apply low confidence escalation logic
        parsedResponse.requiresHuman = this.shouldRequireHuman(parsedResponse);

        // Get token usage
        const usage = {
            inputTokens: result.response.usageMetadata?.promptTokenCount || 0,
            outputTokens: result.response.usageMetadata?.candidatesTokenCount || 0,
            totalTokens: result.response.usageMetadata?.totalTokenCount || 0,
        };

        return {
            response: parsedResponse,
            usage,
            latencyMs,
            model: GEMINI_MODELS.PRIMARY,
        };
    }

    /**
     * Determine if a response requires human review
     */
    private shouldRequireHuman(response: AIResponseSchema): boolean {
        // Explicit escalation flag
        if (response.escalate) {
            return true;
        }

        // Low confidence threshold
        if (response.confidence < CONFIDENCE_THRESHOLD) {
            return true;
        }

        return false;
    }

    /**
     * Generate auto-reply for guest message
     */
    async autoReply(message: string, context: string = ''): Promise<GeminiResponse> {
        return this.generate({
            scenario: 'AUTO_REPLY',
            variables: { message, context },
        });
    }

    /**
     * Translate text to target language
     */
    async translate(text: string, targetLanguage: string): Promise<GeminiResponse> {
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
    ): Promise<GeminiResponse> {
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
    }): Promise<GeminiResponse> {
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
    ): Promise<GeminiResponse> {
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
     * Rough estimate: ~4 characters per token for English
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

export const geminiClient = new GeminiClient();
