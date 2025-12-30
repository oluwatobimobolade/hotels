# HotelOps Platform - Quick Start Guide

Get HotelOps running in 3 steps on **Windows**, **macOS**, or **Linux**!

## Step 1: Install Node.js

### Windows
1. Visit https://nodejs.org/ (download LTS version)
2. Run the installer and follow the prompts
3. Restart your computer
4. Open Command Prompt and verify:
   ```cmd
   node --version
   ```

### macOS
Using Homebrew (recommended):
```bash
brew install node
```

Or download from https://nodejs.org/

Verify installation:
```bash
node --version
```

### Linux (Ubuntu/Debian)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

Verify installation:
```bash
node --version
```

---

## Step 2: Extract/Clone HotelOps

### From ZIP File
- Extract the `hotelops-platform.zip` file
- Open a terminal/command prompt in the extracted folder

### From GitHub
```bash
git clone https://github.com/your-org/hotelops-platform.git
cd hotelops-platform
```

---

## Step 3: Start the Application

### Windows
**Option A: Double-click**
```
start.bat
```

**Option B: Command Prompt**
```cmd
npm start
```

### macOS/Linux
**Option A: Terminal**
```bash
./start-unix.sh
```

**Option B: npm (Works everywhere)**
```bash
npm start
```

---

## That's It! 🎉

Once started, you'll see:
```
✅ SYSTEM OPERATIONAL
   📱 Frontend:  http://localhost:5173
   🔌 Backend:   http://localhost:3001/api/v1
   📧 Login:     admin@hotel.com
   🔑 Password:  password123
```

Open your browser to **http://localhost:5173** and log in!

---

## Troubleshooting

### "Node.js is not installed"
- Download and install from https://nodejs.org/
- **Windows**: Restart your computer after installation
- **macOS/Linux**: Run `brew install node` or use the system package manager

### "Port 3001/5173 already in use"
- The startup script handles this automatically
- If issues persist, close other applications using those ports

### "npm: command not found"
- Node.js may not be in your PATH
- **Windows**: Restart your computer after Node.js installation
- **macOS**: Install via Homebrew: `brew install node`
- **Linux**: Use your package manager

### Permission denied on Unix
```bash
chmod +x start-unix.sh
./start-unix.sh
```

---

## Detailed Setup

For more detailed platform-specific guides, see **README_CROSS_PLATFORM.md**

---

## Quick Commands

```bash
# Start everything
npm start

# Start just backend
npm run dev:backend

# Start just frontend
npm run dev:frontend

# Build for production
npm run build

# Manage database
npm run db:seed      # Add sample data
npm run db:reset     # Reset database
npm run db:studio    # Open database GUI

# Run tests
npm run test

# Clean install
npm run clean && npm install && npm start
```

---

**Ready to go?** Run `npm start` and enjoy HotelOps! 🚀
