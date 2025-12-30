# APPENDIX C: Code Listings

This appendix contains the key code implementations referenced in the main report body.

---

## Figure C1: Authentication Middleware

**File:** `backend/src/middleware/auth.middleware.ts`

This middleware validates JWT tokens and ensures the user still exists in the database, preventing issues with stale tokens after database reseeds.

```typescript
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils';
import { UnauthorizedError } from './error.middleware';
import { prisma } from '../config';

/**
 * Authentication middleware that validates JWT tokens
 * Extracts user info and hotel ID from token and attaches to request
 * Also validates that the user still exists in the database (prevents stale tokens)
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError('No token provided');
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        try {
            const payload = verifyToken(token);

            // CRITICAL: Verify user still exists (prevents stale token issues after reseed)
            const userExists = await prisma.user.findUnique({
                where: { id: payload.userId },
                select: { id: true }
            });

            if (!userExists) {
                throw new UnauthorizedError('Session expired. Please log in again.');
            }

            req.user = payload;
            req.hotelId = payload.hotelId;
            next();
        } catch (error) {
            if (error instanceof UnauthorizedError) {
                throw error;
            }
            if (error instanceof Error && error.name === 'TokenExpiredError') {
                throw new UnauthorizedError('Token expired');
            }
            throw new UnauthorizedError('Invalid token');
        }
    } catch (error) {
        next(error);
    }
}

/**
 * Optional authentication - doesn't fail if no token, but sets user if valid token exists
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
    try {
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            try {
                const payload = verifyToken(token);
                req.user = payload;
                req.hotelId = payload.hotelId;
            } catch {
                // Token invalid, continue without user
            }
        }
        next();
    } catch (error) {
        next(error);
    }
}
```

**Key Implementation Details:**
- **Line 25-28**: Database verification prevents stale tokens from being accepted
- **Line 41-43**: Specific handling for expired tokens vs invalid tokens
- **Lines 54-71**: Optional auth pattern for public endpoints that can benefit from user context

---

## Figure C2: Booking Conflict Detection Code

**File:** `backend/src/services/booking.service.ts`

This service handles booking creation with transaction-based conflict prevention using date range overlap detection.

```typescript
import { prisma } from '../config';
import { BookingStatus, Prisma, RoomStatus } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { ConflictError, NotFoundError, ValidationError } from '../middleware';
import type { CreateBookingInput, BookingWithDetails } from '../types';

/**
 * Advisory lock key generator for room availability
 * Uses a consistent hash to create a lock for a specific hotel + date range
 */
function getAvailabilityLockKey(hotelId: string, checkIn: Date, checkOut: Date): bigint {
    // Create a deterministic key from hotel ID and date range
    const keyString = `${hotelId}-${checkIn.toISOString()}-${checkOut.toISOString()}`;
    let hash = BigInt(0);
    for (let i = 0; i < keyString.length; i++) {
        hash = (hash * BigInt(31) + BigInt(keyString.charCodeAt(i))) % BigInt(2147483647);
    }
    return hash;
}

/**
 * Calculate total nights between dates
 */
function calculateNights(checkIn: Date, checkOut: Date): number {
    const diffTime = checkOut.getTime() - checkIn.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Booking Service - Create booking with conflict detection
 */
export class BookingService {
    /**
     * Create a new booking with advisory lock to prevent double booking
     * 
     * This uses PostgreSQL advisory locks to ensure that concurrent requests
     * for the same date range are serialized, preventing double bookings.
     */
    async createBooking(
        hotelId: string,
        input: CreateBookingInput,
        createdById?: string
    ): Promise<BookingWithDetails> {
        const checkInDate = new Date(input.checkInDate);
        const checkOutDate = new Date(input.checkOutDate);
        const lockKey = getAvailabilityLockKey(hotelId, checkInDate, checkOutDate);

        // Use a transaction with advisory lock
        return await prisma.$transaction(async (tx) => {
            // Acquire advisory lock for this hotel + date range
            // pg_advisory_xact_lock is released automatically at end of transaction
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

            // Verify room type exists and belongs to this hotel
            const roomType = await tx.roomType.findFirst({
                where: {
                    id: input.roomTypeId,
                    hotel_id: hotelId,
                    is_active: true,
                },
            });

            if (!roomType) {
                throw new NotFoundError('Room type');
            }

            // Check room availability for the requested dates
            const availableRoomsCount = await this.getAvailableRoomsCount(
                tx,
                hotelId,
                input.roomTypeId,
                checkInDate,
                checkOutDate
            );

            if (availableRoomsCount < 1) {
                throw new ConflictError(
                    `No ${roomType.name} rooms available for the selected dates`
                );
            }

            // ... guest creation and booking creation logic ...

            // Calculate total amount
            const nights = calculateNights(checkInDate, checkOutDate);
            const totalAmount = roomType.base_rate.toNumber() * nights;

            // Create the booking
            const booking = await tx.booking.create({
                data: {
                    id: uuidv4(),
                    hotel_id: hotelId,
                    guest_id: guest.id,
                    room_type_id: input.roomTypeId,
                    booking_number: generateBookingNumber(),
                    check_in_date: checkInDate,
                    check_out_date: checkOutDate,
                    status: BookingStatus.CONFIRMED,
                    total_amount: totalAmount,
                    // ... other fields ...
                },
            });

            return this.formatBookingResponse(booking, nights);
        }, {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            timeout: 10000,
        });
    }

    /**
     * Get count of available rooms for a room type and date range
     * Uses interval overlap detection: (checkIn < existingCheckOut) AND (checkOut > existingCheckIn)
     */
    private async getAvailableRoomsCount(
        tx: Prisma.TransactionClient,
        hotelId: string,
        roomTypeId: string,
        checkIn: Date,
        checkOut: Date
    ): Promise<number> {
        // Get total rooms of this type
        const totalRooms = await tx.room.count({
            where: {
                hotel_id: hotelId,
                room_type_id: roomTypeId,
                is_active: true,
                status: {
                    in: [RoomStatus.AVAILABLE, RoomStatus.CLEANING],
                },
            },
        });

        // Get rooms with overlapping bookings using interval overlap formula
        const bookedRoomsCount = await tx.booking.count({
            where: {
                hotel_id: hotelId,
                room_type_id: roomTypeId,
                status: {
                    in: [
                        BookingStatus.PENDING,
                        BookingStatus.CONFIRMED,
                        BookingStatus.CHECKED_IN,
                    ],
                },
                // Date overlap detection: (startA < endB) AND (startB < endA)
                AND: [
                    { check_in_date: { lt: checkOut } },
                    { check_out_date: { gt: checkIn } },
                ],
            },
        });

        return totalRooms - bookedRoomsCount;
    }
}
```

**Key Implementation Details:**
- **Lines 10-18**: Advisory lock key generation using hash function for concurrency control
- **Lines 47-49**: Transaction with Serializable isolation level prevents phantom reads
- **Lines 127-137**: Interval overlap detection formula `(startA < endB) AND (startB < endA)`
- **Lines 99-101**: Transaction-based atomicity ensures booking creation is all-or-nothing

---

## Figure C3: Prisma Schema Snippet

**File:** `backend/prisma/schema.prisma`

Core database models showing the entity relationships and field definitions.

```prisma
// This is your Prisma schema file for HotelOps Management Platform
// Configured for SQLite for easy local development

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

// Note: SQLite doesn't support enums, so we use String with validation in the app

// ============================================================================
// CORE MODELS
// ============================================================================

model Hotel {
  id          String   @id @default(uuid())
  name        String
  address     String
  city        String
  country     String
  phone       String
  email       String
  timezone    String   @default("UTC")
  currency    String   @default("USD")
  is_active   Boolean  @default(true)
  created_at  DateTime @default(now())
  updated_at  DateTime @updatedAt

  // Relations
  users              User[]
  room_types         RoomType[]
  rooms              Room[]
  bookings           Booking[]
  housekeeping_tasks HousekeepingTask[]
  inventory_items    InventoryItem[]
  ai_conversations   AIConversation[]

  @@map("hotels")
}

model User {
  id            String   @id @default(uuid())
  hotel_id      String
  email         String
  password_hash String
  first_name    String
  last_name     String
  role          String   @default("FRONT_DESK") // ADMIN, MANAGER, FRONT_DESK, HOUSEKEEPING, MAINTENANCE
  is_active     Boolean  @default(true)
  last_login    DateTime?
  created_at    DateTime @default(now())
  updated_at    DateTime @updatedAt

  // Relations
  hotel              Hotel              @relation(fields: [hotel_id], references: [id], onDelete: Cascade)
  bookings_created   Booking[]          @relation("BookingCreatedBy")
  housekeeping_tasks HousekeepingTask[] @relation("HousekeepingAssignee")
  ai_conversations   AIConversation[]

  @@unique([hotel_id, email])
  @@index([hotel_id])
  @@index([email])
  @@map("users")
}

model Booking {
  id                  String    @id @default(uuid())
  hotel_id            String
  guest_id            String
  room_type_id        String
  created_by_id       String?
  booking_number      String    @unique
  check_in_date       DateTime
  check_out_date      DateTime
  adults              Int       @default(1)
  children            Int       @default(0)
  status              String    @default("PENDING") // PENDING, CONFIRMED, CHECKED_IN, CHECKED_OUT, CANCELLED, NO_SHOW
  total_amount        Float
  paid_amount         Float     @default(0)
  payment_status      String    @default("PENDING") // PENDING, PARTIAL, PAID, REFUNDED
  special_requests    String?
  internal_notes      String?
  source              String?
  cancellation_reason String?
  cancelled_at        DateTime?
  checked_in_at       DateTime?
  checked_out_at      DateTime?
  created_at          DateTime  @default(now())
  updated_at          DateTime  @updatedAt

  // Relations
  hotel       Hotel            @relation(fields: [hotel_id], references: [id], onDelete: Cascade)
  guest       Guest            @relation(fields: [guest_id], references: [id], onDelete: Cascade)
  room_type   RoomType         @relation(fields: [room_type_id], references: [id], onDelete: Cascade)
  created_by  User?            @relation("BookingCreatedBy", fields: [created_by_id], references: [id], onDelete: SetNull)
  allocations RoomAllocation[]
  payments    Payment[]

  @@index([hotel_id])
  @@index([guest_id])
  @@index([room_type_id])
  @@index([status])
  @@index([check_in_date, check_out_date])
  @@index([booking_number])
  @@map("bookings")
}

model RoomAllocation {
  id             String    @id @default(uuid())
  booking_id     String
  room_id        String
  allocated_at   DateTime  @default(now())
  deallocated_at DateTime?
  created_at     DateTime  @default(now())
  updated_at     DateTime  @updatedAt

  // Relations
  booking Booking @relation(fields: [booking_id], references: [id], onDelete: Cascade)
  room    Room    @relation(fields: [room_id], references: [id], onDelete: Cascade)

  @@index([booking_id])
  @@index([room_id])
  @@index([allocated_at])
  @@map("room_allocations")
}

model AIConversation {
  id             String    @id @default(uuid())
  hotel_id       String
  guest_id       String?
  user_id        String?
  context        String
  status         String    @default("active")
  requires_human Boolean   @default(false)
  escalated_at   DateTime?
  resolved_at    DateTime?
  metadata       String?   @default("{}")
  created_at     DateTime  @default(now())
  updated_at     DateTime  @updatedAt

  // Relations
  hotel    Hotel       @relation(fields: [hotel_id], references: [id], onDelete: Cascade)
  guest    Guest?      @relation(fields: [guest_id], references: [id], onDelete: SetNull)
  user     User?       @relation(fields: [user_id], references: [id], onDelete: SetNull)
  messages AIMessage[]

  @@index([hotel_id])
  @@index([guest_id])
  @@index([requires_human])
  @@index([status])
  @@map("ai_conversations")
}

model AIMessage {
  id              String   @id @default(uuid())
  conversation_id String
  role            String   // USER, ASSISTANT, SYSTEM
  content         String
  confidence      Float?
  escalate        Boolean  @default(false)
  requires_human  Boolean  @default(false)
  token_count     Int?
  model_used      String?
  latency_ms      Int?
  metadata        String?  @default("{}")
  created_at      DateTime @default(now())

  // Relations
  conversation AIConversation @relation(fields: [conversation_id], references: [id], onDelete: Cascade)

  @@index([conversation_id])
  @@index([role])
  @@index([requires_human])
  @@index([created_at])
  @@map("ai_messages")
}
```

**Key Schema Design Decisions:**
- **UUID Primary Keys**: All entities use UUIDs for globally unique identifiers
- **String-based Enums**: SQLite compatibility requires string storage with application-level validation
- **Cascade Deletes**: Parent deletion automatically removes child records
- **Composite Indexes**: Optimized for common query patterns (e.g., `check_in_date, check_out_date`)
- **Soft Delete Pattern**: `is_active` fields allow logical deletion while preserving data

---

## Figure C4: AI Integration Handler

**File:** `backend/src/controllers/ai-chat.controller.ts`

This controller handles AI-powered chat with fallback handling and escalation logic.

```typescript
import { Request, Response } from 'express';
import { prisma } from '../config';
import { v4 as uuidv4 } from 'uuid';
import { groqAIClient, escalationService } from '../services/ai';
import { asyncHandler, NotFoundError } from '../middleware';
import type { ApiResponse } from '../types';

/**
 * POST /api/v1/ai/chat
 * AI-powered guest chat endpoint with fallback and escalation handling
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
        console.error('AI API Error:', error.message || error);
        aiError = true;

        // Create fallback response when AI is unavailable
        aiResult = {
            response: {
                content: `I apologize, but I'm currently experiencing technical difficulties 
                         connecting to my AI services. Your message has been received and 
                         will be reviewed by our staff shortly.
                         
                         In the meantime, for immediate assistance:
                         - 📞 Call our front desk
                         - 💬 Visit our reception desk
                         - ✉️ Email us at support@hotel.com
                         
                         Thank you for your patience!`,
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

    // Evaluate escalation based on response confidence and guest status
    const escalationResult = escalationService.evaluateEscalation(
        aiResult.response,
        {
            isVip: conversation.guest?.is_vip || false,
            hasPreviousComplaints: false, // Would check history
            bookingValue: 0, // Would look up booking
        }
    );

    // Save AI response to database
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
```

**Key Implementation Details:**
- **Lines 17-23**: User validation prevents foreign key errors from stale JWT tokens
- **Lines 56-60**: Conversation context built from previous messages for coherent responses
- **Lines 73-96**: Fallback response pattern when AI service is unavailable
- **Lines 99-105**: Escalation evaluation considers VIP status and response confidence
- **Lines 123-130**: Automatic escalation creation for human review when needed

---

## Summary of Code Architecture

The code listings above demonstrate several key architectural patterns:

1. **Defense in Depth**: Multiple validation layers (JWT → Database → Business Logic)
2. **Transaction Safety**: Prisma transactions with appropriate isolation levels
3. **Graceful Degradation**: Fallback responses when external services fail
4. **Separation of Concerns**: Controllers handle HTTP, Services handle business logic
5. **Type Safety**: TypeScript throughout with strict type checking

---

*End of Appendix C*
