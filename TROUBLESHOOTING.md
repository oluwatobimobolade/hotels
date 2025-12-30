# 🔍 HotelOps - Complete Troubleshooting Guide

## Quick Status Check

Run this to check if services are running:
```bash
node verify.js
```

This will show you:
- ✅ Backend status (port 3001)
- ✅ Frontend status (port 5173)
- ✅ Overall system health

---

## Common Issues & Solutions

### Issue 1: "Nothing appears when I run npm start"

**Why**: The startup script shows logs in the terminal. This is normal.

**Solution**:
1. Run: `npm start`
2. Wait for the "✅ SYSTEM OPERATIONAL" banner (should appear in 10-15 seconds)
3. If you don't see it, check the output carefully for error messages
4. Once you see it, open http://localhost:5173 in your browser

**Expected Output**:
```
╔════════════════════════════════════════════════════════╗
║            ✅ SYSTEM OPERATIONAL                       ║
╠════════════════════════════════════════════════════════╣
║  📱 Frontend:  http://localhost:5173                  ║
║  🔌 Backend:   http://localhost:3001/api/v1           ║
║  📧 Login:     admin@hotel.com                        ║
║  🔑 Password:  password123                            ║
╚════════════════════════════════════════════════════════╝
```

---

### Issue 2: "Port 3001 already in use"

**Why**: Another process is using the port.

**Solution**:
```bash
# Kill all Node processes
pkill -9 node
pkill -9 npm

# Wait a moment
sleep 2

# Start fresh
npm start
```

Or use the cleanup command:
```bash
lsof -i :3001 | awk 'NR>1 {print $2}' | xargs kill -9
npm start
```

---

### Issue 3: "Port 5173 already in use"

**Same solution as Issue 2**:
```bash
pkill -9 node && sleep 2 && npm start
```

---

### Issue 4: "Backend starts but frontend doesn't"

**Why**: Frontend might be slow to start on first run (building dependencies).

**Solution**:
1. Check if it's still starting: Look for "VITE v5.4.21 ready" in terminal
2. Wait up to 30 seconds for frontend to fully start
3. Then visit http://localhost:5173
4. If it still doesn't work, check browser console (F12) for errors

**If still failing**:
```bash
# Kill everything
pkill -9 node npm
sleep 2

# Start just frontend to test
cd frontend
npm run dev

# Check for error messages
```

---

### Issue 5: "Backend won't connect to database"

**Error**: "Unable to connect to database"

**Solution**:
1. Check backend/.env exists:
   ```bash
   cat backend/.env
   ```

2. Should contain:
   ```
   DATABASE_URL="file:./prisma/dev.db"
   ```

3. If missing, create it:
   ```bash
   cat > backend/.env << 'EOF'
   NODE_ENV=development
   PORT=3001
   DATABASE_URL="file:./prisma/dev.db"
   JWT_SECRET="hotelops-dev-secret-key-123"
   JWT_EXPIRES_IN="7d"
   GROQ_API_KEY="YOUR_GROQ_API_KEY"
   EOF
   ```

4. Reset database:
   ```bash
   cd backend
   npm run db:reset
   npm run db:seed
   ```

---

### Issue 6: "Can't login to the app"

**Default credentials**:
- Email: `admin@hotel.com`
- Password: `password123`

**If login fails**:
1. Check backend is running: http://localhost:3001/api/v1/health
2. Should see: `{"status":"ok"}`
3. If not, backend isn't running properly

**If backend is running but login fails**:
1. Reset the database:
   ```bash
   cd backend
   npm run db:reset
   npm run db:seed
   ```

2. Try logging in again

---

### Issue 7: "I see an error page or blank page"

**Solution**:

1. **Clear browser cache**:
   - Cmd+Shift+Delete (macOS) or Ctrl+Shift+Delete (Windows)
   - Select "All time"
   - Check "Cookies and site data"
   - Click "Clear data"

2. **Hard refresh browser**:
   - Cmd+Shift+R (macOS)
   - Ctrl+Shift+R (Windows)
   - Or F12 → Network tab → Disable cache → Refresh

3. **Check console for errors**:
   - F12 to open developer tools
   - Click "Console" tab
   - Look for red error messages
   - Note the error and check below for solutions

---

### Issue 8: "Network error" or "API not responding"

**Why**: Backend might not be fully started.

**Solution**:
1. Check backend health:
   ```bash
   curl http://localhost:3001/api/v1/health
   ```

2. Should respond with:
   ```json
   {"status":"ok"}
   ```

3. If no response, backend isn't running:
   ```bash
   pkill -9 node npm
   sleep 2
   npm start
   ```

4. Wait 10 seconds and try curl again

---

### Issue 9: "Frontend loads but shows nothing"

**Why**: App is loading from API but API might not be responding.

**Solution**:
1. Open browser console (F12)
2. Check for errors (red text)
3. Common error: "Failed to fetch from /api/v1/..."
4. This means backend isn't running

**Fix**:
```bash
# Check backend is actually running
lsof -i :3001

# If not running, start it
npm start
```

---

### Issue 10: "Database errors like 'Prisma migration failed'"

**Solution**:
```bash
cd backend

# Reset everything
npm run db:reset

# Seed with sample data
npm run db:seed

# Try again
npm start
```

---

## Diagnostic Commands

### Check if services are running
```bash
# Backend
lsof -i :3001

# Frontend  
lsof -i :5173
```

### Check backend health
```bash
curl http://localhost:3001/api/v1/health
```

### Check frontend
```bash
curl http://localhost:5173
```

### View backend logs
```bash
# If running in terminal, you'll see logs there
# Or check the server output for errors
```

### View frontend logs
```bash
# Open browser console: F12
# Check for any error messages in red
```

### Check environment
```bash
node --version
npm --version
cat backend/.env
```

---

## Reset Everything

If nothing works, do a complete reset:

```bash
# Kill all processes
pkill -9 node npm
sleep 2

# Clean build
npm run clean

# Install dependencies
npm install

# Start fresh
npm start
```

---

## Advanced Troubleshooting

### Run diagnostic script
```bash
node start-diagnostic.js
```

This will:
- Check Node.js and npm
- Verify configuration files
- Test each service independently
- Show detailed error messages

### Use verification script
```bash
node verify.js
```

This checks:
- Backend health (port 3001)
- Frontend status (port 5173)
- Shows overall system status

### Check individual services

**Backend only**:
```bash
cd backend
npm run dev
```

**Frontend only**:
```bash
cd frontend
npm run dev
```

---

## Performance Issues

### Frontend is slow
1. Wait for first page load (Vite builds on first access)
2. Check browser network tab (F12 → Network)
3. Clear browser cache
4. Restart frontend: `npm run dev:frontend`

### Backend is slow
1. Check if database operations are the issue
2. Verify database file exists: `ls -la backend/prisma/dev.db`
3. Try: `npm run db:reset && npm run db:seed`

---

## Getting More Help

1. **Check the logs**: Look at terminal output carefully
2. **Use diagnostic script**: `node start-diagnostic.js`
3. **Use verification script**: `node verify.js`
4. **Read the docs**: 
   - QUICK_START.md
   - README_CROSS_PLATFORM.md
   - README.md

---

## What Should Work

✅ `npm start` starts both services
✅ Backend listens on port 3001
✅ Frontend listens on port 5173
✅ Services start in sequence (backend first, then frontend)
✅ Success banner shows "✅ SYSTEM OPERATIONAL"
✅ http://localhost:5173 opens in browser
✅ Login with admin@hotel.com / password123 works
✅ Dashboard appears with content
✅ All CRUD operations work
✅ Hot reload works when you edit code

---

## Summary

The application should work with a single command:

```bash
npm start
```

If it doesn't:
1. Run: `node verify.js` (checks if services running)
2. Run: `node start-diagnostic.js` (detailed diagnostics)
3. Check this guide for your specific issue
4. Run: `npm run clean && npm start` (nuclear reset)

That's it! 🚀
