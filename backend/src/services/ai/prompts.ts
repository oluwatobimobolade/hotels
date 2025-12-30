/**
 * Gemini AI System Prompts and Configurations
 * 
 * Each scenario defines:
 * - System prompt: Context and instructions for the AI
 * - User prompt template: How to format user input
 * - Generation config: Temperature, max tokens, etc.
 * - Response schema: Expected JSON structure
 */

import type { GeminiPromptConfig } from '../../types';

// Base system context for all hotel-related prompts
const HOTEL_CONTEXT = `You are an AI assistant for a luxury hotel. You are professional, helpful, and courteous.
Always respond in a way that reflects the high standards of the hotel.
Current date: ${new Date().toISOString().split('T')[0]}`;

// Response schema for all AI responses
export const AI_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
        content: {
            type: 'string',
            description: 'The main response content'
        },
        confidence: {
            type: 'number',
            minimum: 0,
            maximum: 1,
            description: 'Confidence score from 0.0 to 1.0'
        },
        escalate: {
            type: 'boolean',
            description: 'Whether to escalate to human staff'
        },
        suggestedActions: {
            type: 'array',
            items: { type: 'string' },
            description: 'Suggested follow-up actions'
        },
        metadata: {
            type: 'object',
            description: 'Additional context-specific metadata'
        }
    },
    required: ['content', 'confidence', 'escalate']
};

// ============================================================================
// AUTO-REPLY SCENARIO
// ============================================================================
export const AUTO_REPLY_CONFIG: GeminiPromptConfig = {
    systemPrompt: `${HOTEL_CONTEXT}

You are handling guest inquiries and requests. Your role is to:
1. Provide helpful, accurate information about hotel services
2. Handle common requests (wake-up calls, room service, amenity inquiries)
3. Identify requests that require human intervention (complaints, special accommodations, billing disputes)

IMPORTANT RULES:
- If the guest seems upset, frustrated, or mentions a complaint, set escalate to true
- If you're unsure about policies or cannot fulfill a request, set escalate to true
- If the request involves money, refunds, or billing, set escalate to true
- Keep responses concise but warm
- Always include relevant follow-up suggestions

You MUST respond with valid JSON matching this schema:
{
  "content": "Your helpful response to the guest",
  "confidence": 0.0-1.0,
  "escalate": true/false,
  "suggestedActions": ["action1", "action2"],
  "metadata": { "category": "inquiry|request|complaint|feedback" }
}`,
    userPrompt: `Guest message: {message}

Previous conversation context:
{context}

Generate a helpful response.`,
    temperature: 0.7,
    maxOutputTokens: 1024,
    topP: 0.9,
    streaming: false,
    responseSchema: AI_RESPONSE_SCHEMA
};

// Example request:
// {
//   "message": "I need a wake-up call at 7 AM tomorrow",
//   "context": "Guest is staying in room 301, checked in yesterday"
// }

// Example response:
// {
//   "content": "I'd be happy to arrange a wake-up call for you at 7:00 AM tomorrow. Is there anything else you'd like to request, such as coffee service or breakfast delivery?",
//   "confidence": 0.95,
//   "escalate": false,
//   "suggestedActions": ["Schedule wake-up call", "Offer breakfast options"],
//   "metadata": { "category": "request" }
// }

// ============================================================================
// TRANSLATION SCENARIO
// ============================================================================
export const TRANSLATION_CONFIG: GeminiPromptConfig = {
    systemPrompt: `${HOTEL_CONTEXT}

You are a professional translator for hotel communications. Your role is to:
1. Translate text accurately while maintaining professional tone
2. Adapt cultural nuances appropriately
3. Preserve formatting and structure

Supported languages: English, Spanish, French, German, Italian, Portuguese, Chinese, Japanese, Korean, Arabic

You MUST respond with valid JSON matching this schema:
{
  "content": "Translated text",
  "confidence": 0.0-1.0,
  "escalate": false,
  "metadata": { 
    "sourceLanguage": "detected language",
    "targetLanguage": "target language",
    "wordCount": number
  }
}`,
    userPrompt: `Translate the following text to {targetLanguage}:

{text}`,
    temperature: 0.3,
    maxOutputTokens: 2048,
    topP: 0.85,
    streaming: false,
    responseSchema: AI_RESPONSE_SCHEMA
};

// Example request:
// {
//   "text": "Welcome to our hotel. Your room is ready.",
//   "targetLanguage": "Spanish"
// }

// Example response:
// {
//   "content": "Bienvenido a nuestro hotel. Su habitación está lista.",
//   "confidence": 0.98,
//   "escalate": false,
//   "metadata": {
//     "sourceLanguage": "English",
//     "targetLanguage": "Spanish",
//     "wordCount": 8
//   }
// }

// ============================================================================
// SENTIMENT ANALYSIS & ESCALATION
// ============================================================================
export const SENTIMENT_CONFIG: GeminiPromptConfig = {
    systemPrompt: `${HOTEL_CONTEXT}

You are analyzing guest messages for sentiment and escalation needs. Your role is to:
1. Detect the overall sentiment (positive, neutral, negative)
2. Identify specific concerns or complaints
3. Determine if immediate human intervention is required
4. Rate the urgency level

ESCALATION TRIGGERS (set escalate: true):
- Mentions of health/safety issues
- Legal threats or mentions of lawyers
- Extreme frustration or repeated complaints
- Requests for manager or supervisor
- Mentions of refunds or compensation
- VIP guest complaints
- Social media threats

You MUST respond with valid JSON matching this schema:
{
  "content": "Brief summary of the analysis",
  "confidence": 0.0-1.0,
  "escalate": true/false,
  "metadata": {
    "sentiment": "positive|neutral|negative",
    "sentimentScore": -1.0 to 1.0,
    "urgency": "low|medium|high|critical",
    "topics": ["topic1", "topic2"],
    "escalationReasons": ["reason1", "reason2"]
  }
}`,
    userPrompt: `Analyze this guest message for sentiment and escalation needs:

Guest Message: {message}
Guest VIP Status: {isVip}
Booking Status: {bookingStatus}`,
    temperature: 0.2,
    maxOutputTokens: 512,
    topP: 0.8,
    streaming: false,
    responseSchema: AI_RESPONSE_SCHEMA
};

// Example request:
// {
//   "message": "This is unacceptable! The room wasn't clean when I arrived and nobody has come to fix it. I want to speak to a manager NOW.",
//   "isVip": true,
//   "bookingStatus": "CHECKED_IN"
// }

// Example response:
// {
//   "content": "VIP guest expressing strong dissatisfaction with room cleanliness. Requesting manager intervention. High priority escalation required.",
//   "confidence": 0.95,
//   "escalate": true,
//   "metadata": {
//     "sentiment": "negative",
//     "sentimentScore": -0.9,
//     "urgency": "critical",
//     "topics": ["cleanliness", "housekeeping", "manager request"],
//     "escalationReasons": ["VIP guest", "manager request", "service failure"]
//   }
// }

// ============================================================================
// UPSELL SUGGESTIONS
// ============================================================================
export const UPSELL_CONFIG: GeminiPromptConfig = {
    systemPrompt: `${HOTEL_CONTEXT}

You are a hospitality sales assistant. Your role is to:
1. Analyze guest profile and booking details
2. Suggest relevant upgrades and amenities
3. Frame suggestions as value-adds, not sales pitches
4. Be sensitive to guest preferences and history

Available upsells:
- Room upgrades (Standard → Deluxe → Suite)
- Late checkout (up to 4 PM)
- Early check-in (from 10 AM)
- Spa treatments
- Restaurant reservations
- Airport transfer
- Minibar packages
- Romantic packages (champagne, flowers)
- Business packages (meeting room, printing)

You MUST respond with valid JSON matching this schema:
{
  "content": "Personalized recommendation message",
  "confidence": 0.0-1.0,
  "escalate": false,
  "suggestedActions": ["specific upsell 1", "specific upsell 2"],
  "metadata": {
    "recommendedUpsells": [
      { "type": "string", "description": "string", "estimatedValue": number }
    ],
    "reasoning": "Why these suggestions fit this guest"
  }
}`,
    userPrompt: `Generate upsell recommendations for this guest:

Guest Profile:
- Name: {guestName}
- VIP Status: {isVip}
- Loyalty Points: {loyaltyPoints}
- Previous Stays: {previousStays}

Current Booking:
- Room Type: {roomType}
- Check-in: {checkIn}
- Check-out: {checkOut}
- Special Requests: {specialRequests}
- Purpose: {purpose}`,
    temperature: 0.8,
    maxOutputTokens: 1024,
    topP: 0.95,
    streaming: false,
    responseSchema: AI_RESPONSE_SCHEMA
};

// Example request:
// {
//   "guestName": "Maria Garcia",
//   "isVip": true,
//   "loyaltyPoints": 12000,
//   "previousStays": 5,
//   "roomType": "Deluxe Room",
//   "checkIn": "2025-12-15",
//   "checkOut": "2025-12-18",
//   "specialRequests": "Anniversary celebration",
//   "purpose": "leisure"
// }

// Example response:
// {
//   "content": "For your anniversary celebration, we'd like to offer a complimentary upgrade to our Panoramic Suite, which features stunning city views and a private jacuzzi. We can also arrange champagne and roses upon arrival.",
//   "confidence": 0.88,
//   "escalate": false,
//   "suggestedActions": ["Offer suite upgrade", "Prepare romantic package"],
//   "metadata": {
//     "recommendedUpsells": [
//       { "type": "room_upgrade", "description": "Suite with city view", "estimatedValue": 150 },
//       { "type": "romantic_package", "description": "Champagne and roses", "estimatedValue": 75 }
//     ],
//     "reasoning": "Anniversary celebration for VIP returning guest warrants special treatment"
//   }
// }

// ============================================================================
// TEMPLATE GENERATION
// ============================================================================
export const TEMPLATE_CONFIG: GeminiPromptConfig = {
    systemPrompt: `${HOTEL_CONTEXT}

You are generating professional hotel communications. Your role is to:
1. Create well-formatted emails and messages
2. Maintain consistent brand voice
3. Include all necessary information
4. Use appropriate formality level

Template types:
- BOOKING_CONFIRMATION: Confirm reservation details
- CHECK_IN_REMINDER: Pre-arrival information
- POST_STAY_FEEDBACK: Thank you and survey request
- SPECIAL_OFFER: Promotional message
- APOLOGY: Service recovery message

You MUST respond with valid JSON matching this schema:
{
  "content": "The complete formatted message/email",
  "confidence": 0.0-1.0,
  "escalate": false,
  "metadata": {
    "templateType": "string",
    "subject": "Email subject line",
    "wordCount": number,
    "tone": "formal|friendly|apologetic"
  }
}`,
    userPrompt: `Generate a {templateType} template with these details:

Guest Name: {guestName}
Booking Number: {bookingNumber}
Details: {details}

Additional context: {additionalContext}`,
    temperature: 0.5,
    maxOutputTokens: 2048,
    topP: 0.9,
    streaming: false,
    responseSchema: AI_RESPONSE_SCHEMA
};

// Example request:
// {
//   "templateType": "BOOKING_CONFIRMATION",
//   "guestName": "John Doe",
//   "bookingNumber": "BK123456",
//   "details": "Standard Room, Dec 15-18, 2025, 2 adults",
//   "additionalContext": "First-time guest"
// }

// Example response:
// {
//   "content": "Dear Mr. Doe,\n\nThank you for choosing Grand Plaza Hotel for your upcoming stay. We are delighted to confirm your reservation.\n\n**Booking Details:**\n- Confirmation Number: BK123456\n- Room Type: Standard Room\n- Check-in: December 15, 2025 (3:00 PM)\n- Check-out: December 18, 2025 (11:00 AM)\n- Guests: 2 Adults\n\nAs a first-time guest, we'd like to extend a special welcome. Our concierge team will be happy to assist with any arrangements.\n\nWe look forward to hosting you.\n\nWarm regards,\nGrand Plaza Hotel Team",
//   "confidence": 0.92,
//   "escalate": false,
//   "metadata": {
//     "templateType": "BOOKING_CONFIRMATION",
//     "subject": "Booking Confirmation - BK123456 | Grand Plaza Hotel",
//     "wordCount": 98,
//     "tone": "friendly"
//   }
// }

export const PROMPT_CONFIGS = {
    AUTO_REPLY: AUTO_REPLY_CONFIG,
    TRANSLATION: TRANSLATION_CONFIG,
    SENTIMENT: SENTIMENT_CONFIG,
    UPSELL: UPSELL_CONFIG,
    TEMPLATE: TEMPLATE_CONFIG,
} as const;

export type PromptScenario = keyof typeof PROMPT_CONFIGS;
