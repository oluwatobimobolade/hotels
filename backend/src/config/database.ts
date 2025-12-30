import { PrismaClient } from '@prisma/client';
import { env } from './env';

declare global {
    // eslint-disable-next-line no-var
    var prisma: PrismaClient | undefined;
}

const prismaClientSingleton = () => {
    return new PrismaClient({
        log: ['error'], // Disabled verbose logging to prevent slowdown
        datasources: {
            db: {
                url: env.DATABASE_URL,
            },
        },
    });
};

// Use global to prevent multiple instances in development (hot reload)
export const prisma = globalThis.prisma ?? prismaClientSingleton();

if (env.NODE_ENV !== 'production') {
    globalThis.prisma = prisma;
}

export default prisma;
