import OpenAI from 'openai';
import { env } from './env';

// Initialize Groq client (uses OpenAI-compatible API)
// Groq is different from xAI/Grok - it's a company with free tier and fast inference
const groqClient = new OpenAI({
    apiKey: env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1',
    timeout: 15000, // 15 second timeout to prevent hanging
    maxRetries: 2,
});

// Model configurations - using Llama 3.3 on Groq (3.1 was decommissioned)
export const GROQ_MODELS = {
    PRIMARY: 'llama-3.3-70b-versatile',
    FALLBACK: 'llama3-8b-8192',
} as const;

// Generation config presets for different scenarios
export const GROQ_GENERATION_CONFIGS = {
    AUTO_REPLY: {
        temperature: 0.7,
        max_tokens: 1024,
    },
    TRANSLATION: {
        temperature: 0.3,
        max_tokens: 2048,
    },
    SENTIMENT_ANALYSIS: {
        temperature: 0.2,
        max_tokens: 512,
    },
    UPSELL: {
        temperature: 0.8,
        max_tokens: 1024,
    },
    TEMPLATE: {
        temperature: 0.5,
        max_tokens: 2048,
    },
} as const;

export { groqClient };

