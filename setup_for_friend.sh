#!/bin/bash

echo "🏨 HotelOps Auto-Setup 🏨"
echo "============================="

# 1. Install Dependencies
echo "📦 Installing libraries..."
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..

# 2. Database Setup
echo "🗄️ Setting up database..."
cd backend
npx prisma generate
npx prisma migrate dev --name init
npm run seed
cd ..

echo "============================="
echo "✅ Setup Complete!"
echo " "
echo "Action Items:"
echo "1. Make sure you created 'backend/.env' with your API Key."
echo "2. Run 'node start.js' to launch the hotel!"
