#!/bin/bash
# HotelOps Platform Robust Startup Script

# 1. Cleanup
echo "🛑 Stopping any existing processes..."
pkill -f "tsx watch" 2>/dev/null
pkill -f "vite" 2>/dev/null
pkill -f "node" 2>/dev/null

# Clean up zombie lock files if any
rm -f backend/prisma/dev.db-journal 2>/dev/null

cd "$(dirname "$0")"
BACKEND_DIR="$(pwd)/backend"
FRONTEND_DIR="$(pwd)/frontend"

# 2. Check Configuration
echo "🔍 Checking configuration..."
if [ ! -f "$BACKEND_DIR/.env" ]; then
    echo "❌ Error: backend/.env missing! Creating default..."
    cat > "$BACKEND_DIR/.env" << 'EOF'
NODE_ENV=development
PORT=3001
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="hotelops-dev-secret-key-123"
JWT_EXPIRES_IN="7d"
GROQ_API_KEY="YOUR_GROQ_API_KEY"
EOF
fi

# 3. Start Backend
echo "🚀 Starting backend..."
cd "$BACKEND_DIR"
# Force install dependencies if node_modules missing
if [ ! -d "node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    npm install
fi

# Start logging to a file for debugging
npm run dev > "$BACKEND_DIR/server.log" 2>&1 &
BACKEND_PID=$!

echo "⏳ Waiting for backend to be healthy..."

# 4. robust Health Check Loop
MAX_RETRIES=30
COUNT=0
HEALTH_URL="http://localhost:3001/api/v1/health"

while [ $COUNT -lt $MAX_RETRIES ]; do
    if curl -s "$HEALTH_URL" | grep -q "status"; then
        echo "✅ Backend is healthy and responding!"
        break
    fi
    
    # Check if process died
    if ! ps -p $BACKEND_PID > /dev/null; then
        echo "❌ Backend process died unexpectedly!"
        cat "$BACKEND_DIR/server.log"
        exit 1
    fi
    
    echo "   ...waiting ($COUNT/$MAX_RETRIES)"
    sleep 1
    COUNT=$((COUNT+1))
done

if [ $COUNT -eq $MAX_RETRIES ]; then
    echo "❌ Timeout waiting for backend!"
    echo "Here are the last 20 lines of logs:"
    tail -n 20 "$BACKEND_DIR/server.log"
    exit 1
fi

# 5. Start Frontend
echo "🚀 Starting frontend..."
cd "$FRONTEND_DIR"
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    npm install
fi

npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ SYSTEM OPERATIONAL"
echo "   Backend PID: $BACKEND_PID"
echo "   Frontend PID: $FRONTEND_PID"
echo "   Logs: $BACKEND_DIR/server.log"
echo ""
echo "📱 Access: http://localhost:5173"
echo "   Login: admin@hotel.com / password123"
echo ""

wait
