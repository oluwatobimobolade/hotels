const http = require('http');

let attempts = 0;
const maxAttempts = 30;

function checkHealth() {
    attempts++;

    const req = http.request({
        hostname: 'localhost',
        port: 3001,
        path: '/api/v1/health',
        method: 'GET',
        timeout: 2000
    }, (res) => {
        if (res.statusCode === 200) {
            console.log('✅ Backend is ready!');
            process.exit(0);
        } else {
            retry();
        }
    });

    req.on('error', () => retry());
    req.on('timeout', () => { req.destroy(); retry(); });
    req.end();
}

function retry() {
    if (attempts >= maxAttempts) {
        console.log('❌ Backend failed to start after 30 attempts');
        process.exit(1);
    }
    console.log(`⏳ Waiting for backend... (${attempts}/${maxAttempts})`);
    setTimeout(checkHealth, 1000);
}

console.log('🔍 Checking backend health...');
checkHealth();
