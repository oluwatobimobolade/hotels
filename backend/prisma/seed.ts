import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

// Helper to generate booking numbers
function generateBookingNumber(): string {
    const prefix = 'BK';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}${timestamp}${random}`;
}

// Helper to get dates relative to today
function getDate(daysFromNow: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    date.setHours(12, 0, 0, 0);
    return date;
}

async function main() {
    console.log('🌱 Starting database seed...');

    // Clean existing data
    console.log('🧹 Cleaning existing data...');
    await prisma.auditLog.deleteMany();
    await prisma.aIMessage.deleteMany();
    await prisma.aIConversation.deleteMany();
    await prisma.inventoryTransaction.deleteMany();
    await prisma.inventoryItem.deleteMany();
    await prisma.housekeepingTask.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.roomAllocation.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.guest.deleteMany();
    await prisma.room.deleteMany();
    await prisma.roomType.deleteMany();
    await prisma.user.deleteMany();
    await prisma.hotel.deleteMany();

    // Create Hotel
    console.log('🏨 Creating hotel...');
    const hotel = await prisma.hotel.create({
        data: {
            id: uuidv4(),
            name: 'Grand Plaza Hotel',
            address: '123 Main Street',
            city: 'New York',
            country: 'United States',
            phone: '+1-555-0100',
            email: 'info@grandplazahotel.com',
            timezone: 'America/New_York',
            currency: 'USD',
            is_active: true,
        },
    });

    // Create Users
    console.log('👥 Creating users...');
    const passwordHash = await bcrypt.hash('password123', 12);

    const users = await Promise.all([
        prisma.user.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                email: 'admin@hotel.com',
                password_hash: passwordHash,
                first_name: 'Admin',
                last_name: 'User',
                role: 'ADMIN',
                is_active: true,
            },
        }),
        prisma.user.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                email: 'manager@hotel.com',
                password_hash: passwordHash,
                first_name: 'Hotel',
                last_name: 'Manager',
                role: 'MANAGER',
                is_active: true,
            },
        }),
        prisma.user.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                email: 'frontdesk@hotel.com',
                password_hash: passwordHash,
                first_name: 'Front',
                last_name: 'Desk',
                role: 'FRONT_DESK',
                is_active: true,
            },
        }),
        prisma.user.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                email: 'housekeeping@hotel.com',
                password_hash: passwordHash,
                first_name: 'Housekeeping',
                last_name: 'Staff',
                role: 'HOUSEKEEPING',
                is_active: true,
            },
        }),
    ]);

    const [adminUser, , frontDeskUser, housekeepingUser] = users;

    // Create Room Types
    console.log('🛏️ Creating room types...');
    const roomTypes = await Promise.all([
        prisma.roomType.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Standard Room',
                description: 'Comfortable room with essential amenities',
                base_rate: 129.00,
                max_occupancy: 2,
                bed_type: 'Queen',
                amenities: JSON.stringify(['WiFi', 'TV', 'Air Conditioning', 'Mini Fridge']),
                is_active: true,
            },
        }),
        prisma.roomType.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Deluxe Room',
                description: 'Spacious room with premium amenities and city view',
                base_rate: 199.00,
                max_occupancy: 2,
                bed_type: 'King',
                amenities: JSON.stringify(['WiFi', 'TV', 'Air Conditioning', 'Mini Bar', 'City View', 'Work Desk']),
                is_active: true,
            },
        }),
        prisma.roomType.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Suite',
                description: 'Luxury suite with separate living area and panoramic views',
                base_rate: 349.00,
                max_occupancy: 4,
                bed_type: 'King',
                amenities: JSON.stringify(['WiFi', 'TV', 'Air Conditioning', 'Full Bar', 'Panoramic View', 'Living Area', 'Jacuzzi', 'Butler Service']),
                is_active: true,
            },
        }),
        prisma.roomType.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Family Room',
                description: 'Large room perfect for families with children',
                base_rate: 249.00,
                max_occupancy: 5,
                bed_type: 'Two Queens',
                amenities: JSON.stringify(['WiFi', 'TV', 'Air Conditioning', 'Mini Fridge', 'Connecting Door Option', 'Crib Available']),
                is_active: true,
            },
        }),
    ]);

    const [standardRoom, deluxeRoom, suiteRoom, familyRoom] = roomTypes;

    // Create 20 Rooms
    console.log('🚪 Creating 20 rooms...');
    const roomsData = [
        // Standard Rooms (8 rooms: 101-104, 201-204)
        { number: '101', floor: 1, type: standardRoom },
        { number: '102', floor: 1, type: standardRoom },
        { number: '103', floor: 1, type: standardRoom },
        { number: '104', floor: 1, type: standardRoom },
        { number: '201', floor: 2, type: standardRoom },
        { number: '202', floor: 2, type: standardRoom },
        { number: '203', floor: 2, type: standardRoom },
        { number: '204', floor: 2, type: standardRoom },
        // Deluxe Rooms (6 rooms: 301-306)
        { number: '301', floor: 3, type: deluxeRoom },
        { number: '302', floor: 3, type: deluxeRoom },
        { number: '303', floor: 3, type: deluxeRoom },
        { number: '304', floor: 3, type: deluxeRoom },
        { number: '305', floor: 3, type: deluxeRoom },
        { number: '306', floor: 3, type: deluxeRoom },
        // Family Rooms (4 rooms: 401-404)
        { number: '401', floor: 4, type: familyRoom },
        { number: '402', floor: 4, type: familyRoom },
        { number: '403', floor: 4, type: familyRoom },
        { number: '404', floor: 4, type: familyRoom },
        // Suites (2 rooms: 501-502)
        { number: '501', floor: 5, type: suiteRoom },
        { number: '502', floor: 5, type: suiteRoom },
    ];

    const rooms = await Promise.all(
        roomsData.map((room) =>
            prisma.room.create({
                data: {
                    id: uuidv4(),
                    hotel_id: hotel.id,
                    room_type_id: room.type.id,
                    room_number: room.number,
                    floor: room.floor,
                    status: 'AVAILABLE',
                    is_active: true,
                },
            })
        )
    );

    // Create Guests
    console.log('👤 Creating guests...');
    const guests = await Promise.all([
        prisma.guest.create({
            data: {
                id: uuidv4(),
                email: 'john.doe@email.com',
                phone: '+1-555-0101',
                first_name: 'John',
                last_name: 'Doe',
                nationality: 'United States',
                is_vip: false,
                gdpr_consent: true,
                marketing_consent: true,
            },
        }),
        prisma.guest.create({
            data: {
                id: uuidv4(),
                email: 'jane.smith@email.com',
                phone: '+1-555-0102',
                first_name: 'Jane',
                last_name: 'Smith',
                nationality: 'Canada',
                is_vip: true,
                loyalty_points: 5000,
                gdpr_consent: true,
                marketing_consent: false,
            },
        }),
        prisma.guest.create({
            data: {
                id: uuidv4(),
                email: 'bob.wilson@email.com',
                phone: '+1-555-0103',
                first_name: 'Bob',
                last_name: 'Wilson',
                nationality: 'United Kingdom',
                is_vip: false,
                gdpr_consent: true,
                marketing_consent: true,
            },
        }),
        prisma.guest.create({
            data: {
                id: uuidv4(),
                email: 'maria.garcia@email.com',
                phone: '+1-555-0104',
                first_name: 'Maria',
                last_name: 'Garcia',
                nationality: 'Spain',
                is_vip: true,
                loyalty_points: 12000,
                gdpr_consent: true,
                marketing_consent: true,
            },
        }),
        prisma.guest.create({
            data: {
                id: uuidv4(),
                email: 'chen.wei@email.com',
                phone: '+1-555-0105',
                first_name: 'Wei',
                last_name: 'Chen',
                nationality: 'China',
                is_vip: false,
                gdpr_consent: true,
                marketing_consent: false,
            },
        }),
    ]);

    // Create Bookings (mix of past, current, and future)
    console.log('📅 Creating bookings...');
    const bookings = await Promise.all([
        // Current booking (checked in)
        prisma.booking.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                guest_id: guests[0].id,
                room_type_id: standardRoom.id,
                created_by_id: frontDeskUser.id,
                booking_number: generateBookingNumber(),
                check_in_date: getDate(-2),
                check_out_date: getDate(3),
                adults: 2,
                children: 0,
                status: 'CHECKED_IN',
                total_amount: 645.00,
                paid_amount: 645.00,
                payment_status: 'PAID',
                checked_in_at: getDate(-2),
                source: 'DIRECT',
            },
        }),
        // Future booking (confirmed)
        prisma.booking.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                guest_id: guests[1].id,
                room_type_id: deluxeRoom.id,
                created_by_id: frontDeskUser.id,
                booking_number: generateBookingNumber(),
                check_in_date: getDate(5),
                check_out_date: getDate(8),
                adults: 2,
                children: 0,
                status: 'CONFIRMED',
                total_amount: 597.00,
                paid_amount: 200.00,
                payment_status: 'PARTIAL',
                source: 'BOOKING_COM',
            },
        }),
        // Future booking (pending)
        prisma.booking.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                guest_id: guests[2].id,
                room_type_id: familyRoom.id,
                created_by_id: null,
                booking_number: generateBookingNumber(),
                check_in_date: getDate(10),
                check_out_date: getDate(15),
                adults: 2,
                children: 2,
                status: 'PENDING',
                total_amount: 1245.00,
                paid_amount: 0,
                payment_status: 'PENDING',
                special_requests: 'Need a crib for baby. Late check-in around 10 PM.',
                source: 'EXPEDIA',
            },
        }),
        // VIP Suite booking
        prisma.booking.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                guest_id: guests[3].id,
                room_type_id: suiteRoom.id,
                created_by_id: frontDeskUser.id,
                booking_number: generateBookingNumber(),
                check_in_date: getDate(7),
                check_out_date: getDate(12),
                adults: 2,
                children: 0,
                status: 'CONFIRMED',
                total_amount: 1745.00,
                paid_amount: 1745.00,
                payment_status: 'PAID',
                special_requests: 'Champagne on arrival. Allergic to down feathers.',
                source: 'DIRECT',
            },
        }),
        // Past booking (checked out)
        prisma.booking.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                guest_id: guests[4].id,
                room_type_id: standardRoom.id,
                created_by_id: frontDeskUser.id,
                booking_number: generateBookingNumber(),
                check_in_date: getDate(-10),
                check_out_date: getDate(-7),
                adults: 1,
                children: 0,
                status: 'CHECKED_OUT',
                total_amount: 387.00,
                paid_amount: 387.00,
                payment_status: 'PAID',
                checked_in_at: getDate(-10),
                checked_out_at: getDate(-7),
                source: 'DIRECT',
            },
        }),
    ]);

    // Create Room Allocation for checked-in booking
    console.log('🔑 Creating room allocations...');
    await prisma.roomAllocation.create({
        data: {
            id: uuidv4(),
            booking_id: bookings[0].id,
            room_id: rooms[0].id, // Room 101
            allocated_at: getDate(-2),
        },
    });

    // Update room 101 status to occupied
    await prisma.room.update({
        where: { id: rooms[0].id },
        data: { status: 'OCCUPIED' },
    });

    // Create Housekeeping Tasks
    console.log('🧹 Creating housekeeping tasks...');
    await Promise.all([
        prisma.housekeepingTask.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                room_id: rooms[1].id, // Room 102
                assigned_to_id: housekeepingUser.id,
                type: 'DAILY_CLEANING',
                status: 'PENDING',
                priority: 'MEDIUM',
                scheduled_for: new Date(),
            },
        }),
        prisma.housekeepingTask.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                room_id: rooms[2].id, // Room 103
                assigned_to_id: housekeepingUser.id,
                type: 'CHECKOUT_CLEANING',
                status: 'IN_PROGRESS',
                priority: 'HIGH',
                scheduled_for: new Date(),
                started_at: new Date(),
            },
        }),
        prisma.housekeepingTask.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                room_id: rooms[3].id, // Room 104
                assigned_to_id: null,
                type: 'DEEP_CLEANING',
                status: 'PENDING',
                priority: 'LOW',
                scheduled_for: getDate(1),
                notes: 'Monthly deep cleaning scheduled',
            },
        }),
    ]);

    // Create Inventory Items
    console.log('📦 Creating inventory items...');
    const inventoryItems = await Promise.all([
        prisma.inventoryItem.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Bath Towels',
                sku: 'LIN-TWL-001',
                category: 'LINENS',
                description: 'White cotton bath towels',
                unit: 'piece',
                quantity: 150,
                min_quantity: 50,
                max_quantity: 200,
                unit_cost: 15.00,
                supplier: 'Hotel Linens Co.',
                location: 'Storage Room A',
            },
        }),
        prisma.inventoryItem.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Shampoo Bottles',
                sku: 'TOI-SHP-001',
                category: 'TOILETRIES',
                description: '50ml luxury shampoo bottles',
                unit: 'piece',
                quantity: 500,
                min_quantity: 100,
                max_quantity: 1000,
                unit_cost: 2.50,
                supplier: 'Amenity Supplies Ltd.',
                location: 'Storage Room B',
            },
        }),
        prisma.inventoryItem.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'Mini Wine Bottles',
                sku: 'BAR-WIN-001',
                category: 'MINIBAR',
                description: '187ml red wine bottles',
                unit: 'piece',
                quantity: 48,
                min_quantity: 20,
                max_quantity: 100,
                unit_cost: 8.00,
                supplier: 'Beverage Distributors',
                location: 'Bar Storage',
            },
        }),
        prisma.inventoryItem.create({
            data: {
                id: uuidv4(),
                hotel_id: hotel.id,
                name: 'All-Purpose Cleaner',
                sku: 'CLN-APC-001',
                category: 'CLEANING',
                description: 'Professional all-purpose cleaning solution',
                unit: 'gallon',
                quantity: 25,
                min_quantity: 10,
                max_quantity: 50,
                unit_cost: 12.00,
                supplier: 'CleanPro Supplies',
                location: 'Housekeeping Storage',
            },
        }),
    ]);

    // Create Inventory Transactions
    await Promise.all(
        inventoryItems.map((item) =>
            prisma.inventoryTransaction.create({
                data: {
                    id: uuidv4(),
                    inventory_id: item.id,
                    quantity_change: item.quantity,
                    reason: 'Initial stock',
                    notes: 'Seed data - initial inventory setup',
                    created_by_id: adminUser.id,
                },
            })
        )
    );

    // Summary
    console.log('\n✅ Seed completed successfully!');
    console.log('='.repeat(50));
    console.log(`🏨 Hotel: ${hotel.name}`);
    console.log(`👥 Users: ${users.length}`);
    console.log(`🛏️ Room Types: ${roomTypes.length}`);
    console.log(`🚪 Rooms: ${rooms.length}`);
    console.log(`👤 Guests: ${guests.length}`);
    console.log(`📅 Bookings: ${bookings.length}`);
    console.log(`📦 Inventory Items: ${inventoryItems.length}`);
    console.log('='.repeat(50));
    console.log('\n📧 Login credentials:');
    console.log('  Email: admin@hotel.com');
    console.log('  Password: password123');
    console.log('\n🚀 You can now start the application!');
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
