#!/usr/bin/env node

/**
 * HotelOps Platform - Cross-Platform Startup Script
 * Works on Windows, macOS, and Linux
 */

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');

const PROJECT_ROOT = __dirname;
const BACKEND_DIR = path.join(PROJECT_ROOT, 'backend');
const FRONTEND_DIR = path.join(PROJECT_ROOT, 'frontend');

const IS_WINDOWS = process.platform === 'win32';
const SHELL = IS_WINDOWS ? 'cmd' : '/bin/bash';
const SHELL_FLAG = IS_WINDOWS ? '/c' : '-c';

console.log('\n╔════════════════════════════════════════════════════════════╗');
console.log('║   HotelOps Management Platform - Starting...               ║');
console.log(`║   Platform: ${os.platform().padEnd(43)}║`);
console.log('╚════════════════════════════════════════════════════════════╝\n');

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Kill processes by port number (cross-platform)
 */
function killProcessOnPort(port, callback) {
  if (IS_WINDOWS) {
    // Windows: Use netstat and taskkill
    const cmd = `netstat -ano | findstr :${port}`;
    const child = spawnSync('cmd', ['/c', cmd], { encoding: 'utf-8' });
    
    if (child.stdout) {
      const lines = child.stdout.split('\n');
      const pids = new Set();
      lines.forEach(line => {
        const match = line.match(/\s+(\d+)\s*$/);
        if (match) pids.add(match[1]);
      });
      
      pids.forEach(pid => {
        try {
          spawnSync('taskkill', ['/PID', pid, '/F'], { stdio: 'ignore' });
        } catch (e) {
          // Process might already be dead
        }
      });
    }
  } else {
    // macOS/Linux: Use lsof and kill
    const cmd = `lsof -ti :${port}`;
    const child = spawnSync(SHELL, [SHELL_FLAG, cmd], { encoding: 'utf-8' });
    
    if (child.stdout) {
      const pids = child.stdout.trim().split('\n').filter(Boolean);
      pids.forEach(pid => {
        try {
          spawnSync('kill', ['-9', pid], { stdio: 'ignore' });
        } catch (e) {
          // Process might already be dead
        }
      });
    }
  }
  
  callback?.();
}

/**
 * Check if port is available (health check)
 */
function checkHealth(port) {
  return new Promise((resolve) => {
    const req = http.request(`http://localhost:${port}/api/v1/health`, (res) => {
      resolve(res.statusCode === 200);
    });

    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
      req.abort();
      resolve(false);
    });

    req.end();
  });
}

/**
 * Wait for backend to be healthy
 */
async function waitForBackend() {
  let retries = 60; // Increased timeout to 60 seconds
  
  while (retries > 0) {
    const healthy = await checkHealth(3001);
    if (healthy) {
      log('✅ Backend is healthy and responding!', 'green');
      return true;
    }
    
    retries--;
    if (retries > 0) {
      const elapsed = 60 - retries;
      if (elapsed % 5 === 0) { // Log every 5 seconds to reduce spam
        log(`   ⏳ Waiting for backend... (${elapsed}s elapsed)`, 'yellow');
      }
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  
  log('❌ Timeout waiting for backend to become healthy!', 'red');
  return false;
}

/**
 * Create .env file if it doesn't exist
 */
function ensureEnvFile() {
  const envPath = path.join(BACKEND_DIR, '.env');
  
  if (!fs.existsSync(envPath)) {
    log('⚙️  Creating default .env file...', 'blue');
    
    const envContent = `NODE_ENV=development
PORT=3001
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="hotelops-dev-secret-key-123"
JWT_EXPIRES_IN="7d"
GROQ_API_KEY="YOUR_GROQ_API_KEY"
`;
    
    fs.writeFileSync(envPath, envContent);
    log('✅ .env file created', 'green');
  }
}

/**
 * Install dependencies if needed
 */
function ensureDependencies(dir, name) {
  const nodeModulesPath = path.join(dir, 'node_modules');
  
  if (!fs.existsSync(nodeModulesPath)) {
    log(`📦 Installing ${name} dependencies...`, 'yellow');
    
    const npm = IS_WINDOWS ? 'npm.cmd' : 'npm';
    const result = spawnSync(npm, ['install'], {
      cwd: dir,
      stdio: 'inherit',
    });
    
    if (result.error) {
      log(`❌ Failed to install ${name} dependencies`, 'red');
      process.exit(1);
    }
  }
}

/**
 * Start a service
 */
function startService(name, dir, command, args = []) {
  log(`\n🚀 Starting ${name}...`, 'blue');
  
  const service = spawn(SHELL, [SHELL_FLAG, `cd "${dir}" && ${command}`], {
    stdio: 'inherit',
    shell: true,
  });

  return service;
}

/**
 * Main startup sequence
 */
async function main() {
  try {
    // Step 1: Cleanup
    log('\n🛑 Cleaning up old processes...', 'yellow');
    killProcessOnPort(3001, () => {
      killProcessOnPort(5173);
    });

    // Step 2: Configuration
    ensureEnvFile();

    // Step 3: Ensure dependencies
    ensureDependencies(BACKEND_DIR, 'backend');
    ensureDependencies(FRONTEND_DIR, 'frontend');

    // Step 4: Start backend
    log('\n🔧 Starting Backend Server on port 3001...', 'blue');
    const npm = IS_WINDOWS ? 'npm.cmd' : 'npm';
    const backendProcess = spawn(npm, ['run', 'dev'], {
      cwd: BACKEND_DIR,
      stdio: 'inherit',
    });

    // Step 5: Wait for backend health
    log('\n⏳ Waiting for backend to become healthy...', 'yellow');
    const backendReady = await waitForBackend();

    if (!backendReady) {
      log('❌ Backend failed to become healthy', 'red');
      backendProcess.kill();
      process.exit(1);
    }

    // Step 6: Start frontend
    log('\n🔧 Starting Frontend on port 5173...', 'blue');
    const frontendProcess = spawn(npm, ['run', 'dev'], {
      cwd: FRONTEND_DIR,
      stdio: 'inherit',
    });

    // Step 7: Success message
    log('\n╔════════════════════════════════════════════════════════════╗', 'green');
    log('║             ✅ SYSTEM OPERATIONAL                           ║', 'green');
    log('╠════════════════════════════════════════════════════════════╣', 'green');
    log('║  📱 Frontend:  http://localhost:5173                       ║', 'green');
    log('║  🔌 Backend:   http://localhost:3001/api/v1                ║', 'green');
    log('║  📧 Login:     admin@hotel.com                             ║', 'green');
    log('║  🔑 Password:  password123                                 ║', 'green');
    log('╚════════════════════════════════════════════════════════════╝\n', 'green');

    // Cleanup on exit
    process.on('SIGINT', () => {
      log('\n\n🛑 Shutting down...', 'yellow');
      backendProcess.kill();
      frontendProcess.kill();
      process.exit(0);
    });

    // Keep process running
    await Promise.all([
      new Promise(() => backendProcess.on('exit', () => {})),
      new Promise(() => frontendProcess.on('exit', () => {})),
    ]);
  } catch (error) {
    log(`\n❌ Error: ${error.message}`, 'red');
    process.exit(1);
  }
}

main();
