#!/usr/bin/env node

/**
 * HotelOps - Quick Verification Script
 * Checks if everything is working properly
 */

const http = require('http');
const { execSync } = require('child_process');

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function checkPort(port, name) {
  return new Promise((resolve) => {
    const req = http.request(`http://localhost:${port}/`, (res) => {
      resolve(true);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000);
    req.end();
  });
}

async function main() {
  log('\n╔════════════════════════════════════════════════════════╗', 'blue');
  log('║     HotelOps Quick Verification                         ║', 'blue');
  log('╚════════════════════════════════════════════════════════╝\n', 'blue');

  // Check backend
  log('Checking Backend (Port 3001)...', 'yellow');
  const backendUp = await checkPort(3001, 'Backend');
  if (backendUp) {
    const health = await new Promise((resolve) => {
      const req = http.request('http://localhost:3001/api/v1/health', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            resolve(json.status === 'ok' || json.status === 'UP');
          } catch {
            resolve(res.statusCode === 200);
          }
        });
      });
      req.on('error', () => resolve(false));
      req.setTimeout(2000);
      req.end();
    });
    
    if (health) {
      log('✅ Backend is running and healthy\n', 'green');
    } else {
      log('⚠️  Backend is running but health check failed\n', 'yellow');
    }
  } else {
    log('❌ Backend is NOT running (Port 3001 not responding)\n', 'red');
  }

  // Check frontend
  log('Checking Frontend (Port 5173)...', 'yellow');
  const frontendUp = await checkPort(5173, 'Frontend');
  if (frontendUp) {
    log('✅ Frontend is running\n', 'green');
  } else {
    log('❌ Frontend is NOT running (Port 5173 not responding)\n', 'red');
  }

  // Summary
  log('╔════════════════════════════════════════════════════════╗', 'blue');
  if (backendUp && frontendUp) {
    log('║            ✅ ALL SYSTEMS OPERATIONAL                  ║', 'green');
    log('╠════════════════════════════════════════════════════════╣', 'blue');
    log('║  Frontend:  http://localhost:5173                    ║', 'green');
    log('║  Backend:   http://localhost:3001/api/v1             ║', 'green');
    log('║  Login:     admin@hotel.com / password123            ║', 'green');
  } else if (backendUp || frontendUp) {
    log('║          ⚠️  PARTIAL STARTUP - STARTING UP             ║', 'yellow');
    log('╠════════════════════════════════════════════════════════╣', 'blue');
    log('║  If starting for first time, wait 10-20 seconds      ║', 'yellow');
    log('║  Then refresh this check                             ║', 'yellow');
  } else {
    log('║             ❌ NO SERVICES RUNNING                     ║', 'red');
    log('╠════════════════════════════════════════════════════════╣', 'blue');
    log('║  Please start with: npm start                        ║', 'yellow');
  }
  log('╚════════════════════════════════════════════════════════╝\n', 'blue');

  process.exit(backendUp && frontendUp ? 0 : 1);
}

main();
