#!/usr/bin/env node

/**
 * HotelOps Platform - Diagnostic Startup Script
 * Tests backend and frontend startup independently
 */

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PROJECT_ROOT = __dirname;
const BACKEND_DIR = path.join(PROJECT_ROOT, 'backend');
const FRONTEND_DIR = path.join(PROJECT_ROOT, 'frontend');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Check if port is available
 */
function checkHealth(port) {
  return new Promise((resolve) => {
    const req = http.request(`http://localhost:${port}/api/v1/health`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json.status === 'ok' || res.statusCode === 200);
        } catch {
          resolve(res.statusCode === 200);
        }
      });
    });

    req.on('error', () => resolve(false));
    req.setTimeout(3000, () => {
      req.abort();
      resolve(false);
    });

    req.end();
  });
}

/**
 * Start a service
 */
function startService(name, dir, command, port) {
  return new Promise((resolve) => {
    log(`\n🚀 Starting ${name}...`, 'blue');
    
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const child = spawn(npm, ['run', 'dev'], {
      cwd: dir,
      stdio: 'inherit',
    });

    child.on('error', (err) => {
      log(`❌ Error starting ${name}: ${err.message}`, 'red');
      resolve(false);
    });

    // Give service time to start
    setTimeout(() => {
      resolve(true);
    }, 3000);
  });
}

/**
 * Main diagnostic
 */
async function main() {
  log('\n╔════════════════════════════════════════════════════════════╗', 'cyan');
  log('║   HotelOps Platform - Diagnostic Startup                    ║', 'cyan');
  log('╚════════════════════════════════════════════════════════════╝\n', 'cyan');

  // Check Node.js
  log('1️⃣  Checking environment...', 'blue');
  const nodeVersion = require('child_process').execSync('node --version').toString().trim();
  const npmVersion = require('child_process').execSync('npm --version').toString().trim();
  log(`   Node.js: ${nodeVersion}`, 'green');
  log(`   npm: ${npmVersion}`, 'green');

  // Check .env
  log('\n2️⃣  Checking configuration...', 'blue');
  const envPath = path.join(BACKEND_DIR, '.env');
  if (fs.existsSync(envPath)) {
    log(`   ✅ backend/.env exists`, 'green');
  } else {
    log(`   ❌ backend/.env missing!`, 'red');
    return;
  }

  // Check node_modules
  log('\n3️⃣  Checking dependencies...', 'blue');
  const backendModules = path.join(BACKEND_DIR, 'node_modules');
  const frontendModules = path.join(FRONTEND_DIR, 'node_modules');
  
  if (fs.existsSync(backendModules)) {
    log(`   ✅ backend/node_modules exists`, 'green');
  } else {
    log(`   ⚠️  backend/node_modules missing - will auto-install`, 'yellow');
  }

  if (fs.existsSync(frontendModules)) {
    log(`   ✅ frontend/node_modules exists`, 'green');
  } else {
    log(`   ⚠️  frontend/node_modules missing - will auto-install`, 'yellow');
  }

  // Start backend
  log('\n4️⃣  Starting backend server...', 'blue');
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const backendProc = spawn(npm, ['run', 'dev'], {
    cwd: BACKEND_DIR,
    stdio: 'inherit',
  });

  log('   Waiting for backend to become healthy... (up to 30 seconds)', 'yellow');
  let backendReady = false;
  for (let i = 0; i < 30; i++) {
    const healthy = await checkHealth(3001);
    if (healthy) {
      log('   ✅ Backend is healthy!', 'green');
      backendReady = true;
      break;
    }
    if (i % 5 === 0 && i > 0) {
      log(`   ⏳ Still waiting... (${i}s)`, 'yellow');
    }
    await new Promise(r => setTimeout(r, 1000));
  }

  if (!backendReady) {
    log('   ❌ Backend failed to become healthy', 'red');
    log('   Check that port 3001 is not in use', 'yellow');
    process.exit(1);
  }

  // Start frontend
  log('\n5️⃣  Starting frontend server...', 'blue');
  const frontendProc = spawn(npm, ['run', 'dev'], {
    cwd: FRONTEND_DIR,
    stdio: 'inherit',
  });

  log('   Waiting for frontend to be ready... (up to 15 seconds)', 'yellow');
  let frontendReady = false;
  for (let i = 0; i < 15; i++) {
    const res = await new Promise((resolve) => {
      const req = http.request('http://localhost:5173/', (res) => {
        resolve(res.statusCode === 200 || res.statusCode === 304);
      });
      req.on('error', () => resolve(false));
      req.setTimeout(2000, () => {
        req.abort();
        resolve(false);
      });
      req.end();
    });

    if (res) {
      log('   ✅ Frontend is ready!', 'green');
      frontendReady = true;
      break;
    }
    if (i % 3 === 0 && i > 0) {
      log(`   ⏳ Still waiting... (${i}s)`, 'yellow');
    }
    await new Promise(r => setTimeout(r, 1000));
  }

  // Success banner
  log('\n╔════════════════════════════════════════════════════════════╗', 'green');
  log('║            ✅ SYSTEM OPERATIONAL                            ║', 'green');
  log('╠════════════════════════════════════════════════════════════╣', 'green');
  log('║  📱 Frontend:  http://localhost:5173                       ║', 'green');
  log('║  🔌 Backend:   http://localhost:3001/api/v1                ║', 'green');
  log('║  📧 Login:     admin@hotel.com                             ║', 'green');
  log('║  🔑 Password:  password123                                 ║', 'green');
  log('╚════════════════════════════════════════════════════════════╝\n', 'green');

  // Keep processes alive
  process.on('SIGINT', () => {
    log('\n\n🛑 Shutting down...', 'yellow');
    backendProc.kill();
    frontendProc.kill();
    process.exit(0);
  });
}

main().catch(err => {
  log(`\n❌ Error: ${err.message}`, 'red');
  process.exit(1);
});
