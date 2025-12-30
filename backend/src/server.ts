import app from './app';
import { env, prisma } from './config';

const PORT = env.PORT;

async function validateSystem() {
    console.log('🔍 Validating system requirements...');
    const checks = {
        database: false,
        config: true, // Config is pre-validated by env.ts
        ai: false
    };

    // 1. Check Database
    try {
        await prisma.$connect();
        console.log('  ✅ Database connection established');
        checks.database = true;
    } catch (e) {
        console.error('  ❌ Database connection failed:', e);
        throw new Error('Database connection failed');
    }

    // 2. Check AI Configuration (Optional but logged)
    if (env.GROQ_API_KEY) {
        console.log('  ✅ Groq AI: Configured');
    } else {
        console.log('  ⚠️ Groq AI: Missing API Key (some features may be limited)');
    }

    if (env.GEMINI_API_KEY) {
        console.log('  ✅ Gemini AI: Configured');
    } else {
        console.log('  ℹ️ Gemini AI: Not configured (using fallback/Groq)');
    }

    return checks;
}

async function main() {
    try {
        await validateSystem();

        // Start server
        const server = app.listen(PORT, () => {
            console.log(`
🚀 HotelOps API Server running!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📡 Port: ${PORT}
🌍 Environment: ${env.NODE_ENV}
📚 API Base: http://localhost:${PORT}/api/v1
❤️  Health: http://localhost:${PORT}/api/v1/health
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
        });

        // Handle EADDRINUSE (Port already in use)
        server.on('error', (e: any) => {
            if (e.code === 'EADDRINUSE') {
                console.error(`❌ Port ${PORT} is already in use! Please kill the existing process.`);
                process.exit(1);
            }
        });

    } catch (error) {
        console.error('❌ FATAL: Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down gracefully...');
    await prisma.$disconnect();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Shutting down gracefully...');
    await prisma.$disconnect();
    process.exit(0);
});

main();
