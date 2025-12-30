// Test setup file
import { prisma } from '../src/config/database';

// Set test environment
process.env.NODE_ENV = 'test';

// Clean up after all tests
afterAll(async () => {
    await prisma.$disconnect();
});

// Global test timeout
jest.setTimeout(30000);
