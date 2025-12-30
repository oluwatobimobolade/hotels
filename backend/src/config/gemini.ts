import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { env } from './env';

// Initialize Gemini client - only if API key is provided
// Falls back to a dummy key if not configured (Gemini is optional, Groq is primary)
const geminiApiKey = env.GEMINI_API_KEY || 'not-configured';
const genAI = new GoogleGenerativeAI(geminiApiKey);

// Model configurations for different scenarios
export const GEMINI_MODELS = {
    // Primary model - gemini-2.0-flash (non-exp version)
    PRIMARY: 'gemini-2.0-flash',
    // Fallback model
    FALLBACK: 'gemini-2.0-flash',
} as const;

// Get the default model
export function getGeminiModel(modelName: string = GEMINI_MODELS.PRIMARY): GenerativeModel {
    if (!env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not configured. Use Groq instead.');
    }
    return genAI.getGenerativeModel({ model: modelName });
}

// Generation config presets for different scenarios
export const GENERATION_CONFIGS = {
    AUTO_REPLY: {
        temperature: 0.7,
        maxOutputTokens: 1024,
        topP: 0.9,
    },
    TRANSLATION: {
        temperature: 0.3,
        maxOutputTokens: 2048,
        topP: 0.85,
    },
    SENTIMENT_ANALYSIS: {
        temperature: 0.2,
        maxOutputTokens: 512,
        topP: 0.8,
    },
    UPSELL: {
        temperature: 0.8,
        maxOutputTokens: 1024,
        topP: 0.95,
    },
    TEMPLATE: {
        temperature: 0.5,
        maxOutputTokens: 2048,
        topP: 0.9,
    },
} as const;

export { genAI };
