// User role type (string-based for SQLite compatibility)
export type UserRole = 'ADMIN' | 'MANAGER' | 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE';

// Extend Express Request with user info
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
            hotelId?: string;
        }
    }
}

// JWT Payload structure
export interface JwtPayload {
    userId: string;
    hotelId: string;
    email: string;
    role: UserRole;
    iat: number;
    exp: number;
}

// API Response types
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    };
    meta?: {
        page?: number;
        pageSize?: number;
        total?: number;
        totalPages?: number;
    };
}

// Pagination
export interface PaginationQuery {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

// Booking types
export interface CreateBookingInput {
    guestEmail: string;
    guestFirstName: string;
    guestLastName: string;
    guestPhone?: string;
    roomTypeId: string;
    checkInDate: string; // ISO 8601
    checkOutDate: string; // ISO 8601
    adults: number;
    children?: number;
    specialRequests?: string;
    source?: string;
}

export interface BookingWithDetails {
    id: string;
    bookingNumber: string;
    guest: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        phone: string | null;
        isVip: boolean;
    };
    roomType: {
        id: string;
        name: string;
        baseRate: number;
    };
    checkInDate: string;
    checkOutDate: string;
    nights: number;
    adults: number;
    children: number;
    status: string;
    totalAmount: number;
    paidAmount: number;
    paymentStatus: string;
    allocatedRoom?: {
        id: string;
        roomNumber: string;
        floor: number;
    } | null;
    specialRequests: string | null;
    createdAt: string;
}

// AI types
export interface AIResponseSchema {
    content: string;
    confidence: number; // 0.0 - 1.0
    escalate: boolean;
    requiresHuman: boolean;
    suggestedActions?: string[];
    metadata?: Record<string, unknown>;
}

export interface GeminiPromptConfig {
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxOutputTokens: number;
    topP: number;
    streaming: boolean;
    responseSchema: Record<string, unknown>;
}

// Housekeeping types
export interface HousekeepingTaskWithDetails {
    id: string;
    room: {
        id: string;
        roomNumber: string;
        floor: number;
        roomType: string;
    };
    assignedTo: {
        id: string;
        firstName: string;
        lastName: string;
    } | null;
    type: string;
    status: string;
    priority: string;
    notes: string | null;
    scheduledFor: string;
    startedAt: string | null;
    completedAt: string | null;
    durationMinutes: number | null;
}

// Analytics types
export interface OccupancyMetrics {
    date: string;
    totalRooms: number;
    occupiedRooms: number;
    occupancyRate: number;
    adr: number; // Average Daily Rate
    revpar: number; // Revenue Per Available Room
    revenue: number;
}

export interface HousekeepingMetrics {
    date: string;
    totalTasks: number;
    completedTasks: number;
    averageDurationMinutes: number;
    tasksByPriority: {
        low: number;
        medium: number;
        high: number;
        urgent: number;
    };
}

export { };
