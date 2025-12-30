// API Types matching backend response structure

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

export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: 'ADMIN' | 'MANAGER' | 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE';
    hotelId: string;
    hotelName: string;
}

export interface LoginResponse {
    token: string;
    user: User;
}

export interface RoomType {
    id: string;
    name: string;
    description: string | null;
    baseRate: number;
    maxOccupancy: number;
    bedType: string;
    amenities: string[];
}

export interface Room {
    id: string;
    roomNumber: string;
    floor: number;
    status: 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE' | 'OUT_OF_ORDER';
    roomType: {
        id: string;
        name: string;
        baseRate: number;
    };
}

export interface Guest {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    isVip: boolean;
}

export interface Booking {
    id: string;
    bookingNumber: string;
    guest: Guest;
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
    status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
    totalAmount: number;
    paidAmount: number;
    paymentStatus: string;
    allocatedRoom: {
        id: string;
        roomNumber: string;
        floor: number;
    } | null;
    specialRequests: string | null;
    createdAt: string;
}

export interface CreateBookingInput {
    guestEmail: string;
    guestFirstName: string;
    guestLastName: string;
    guestPhone?: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children?: number;
    specialRequests?: string;
    source?: string;
}

export interface HousekeepingTask {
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
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'VERIFIED';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    notes: string | null;
    scheduledFor: string;
    startedAt: string | null;
    completedAt: string | null;
    durationMinutes: number | null;
}

export interface OccupancyMetrics {
    date: string;
    totalRooms: number;
    occupiedRooms: number;
    occupancyRate: number;
    adr: number;
    revpar: number;
    revenue: number;
}

export interface AIMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    confidence?: number;
    requiresHuman?: boolean;
}

export interface AIConversation {
    conversationId: string;
    messages: AIMessage[];
}
