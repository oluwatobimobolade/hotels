/**
 * Retry utility with exponential backoff
 */

interface RetryOptions {
    maxRetries?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    backoffMultiplier?: number;
    retryableErrors?: (error: unknown) => boolean;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
    retryableErrors: () => true,
};

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function calculateDelay(
    attempt: number,
    initialDelay: number,
    maxDelay: number,
    multiplier: number
): number {
    const delay = initialDelay * Math.pow(multiplier, attempt);
    // Add jitter (±25%)
    const jitter = delay * 0.25 * (Math.random() * 2 - 1);
    return Math.min(delay + jitter, maxDelay);
}

export async function withRetry<T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    let lastError: unknown;

    for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            // Check if error is retryable
            if (!opts.retryableErrors(error)) {
                throw error;
            }

            // Don't delay after last attempt
            if (attempt < opts.maxRetries) {
                const delay = calculateDelay(
                    attempt,
                    opts.initialDelayMs,
                    opts.maxDelayMs,
                    opts.backoffMultiplier
                );
                console.log(
                    `Retry attempt ${attempt + 1}/${opts.maxRetries} after ${Math.round(delay)}ms`
                );
                await sleep(delay);
            }
        }
    }

    throw lastError;
}

// Specific retry configuration for Gemini API
export const geminiRetryOptions: RetryOptions = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    backoffMultiplier: 2,
    retryableErrors: (error: unknown) => {
        if (error instanceof Error) {
            const message = error.message.toLowerCase();
            // Retry on rate limits, server errors, and network issues
            return (
                message.includes('rate limit') ||
                message.includes('quota') ||
                message.includes('500') ||
                message.includes('503') ||
                message.includes('timeout') ||
                message.includes('network')
            );
        }
        return false;
    },
};
