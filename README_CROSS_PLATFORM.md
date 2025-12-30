# HotelOps Platform - Cross-Platform Setup Guide

This guide covers setup and running HotelOps on **Windows**, **macOS**, and **Linux**.

## Prerequisites (All Platforms)

### Required Software
- **Node.js** 20.0.0 or higher ([Download](https://nodejs.org/))
- **npm** 9.0.0 or higher (comes with Node.js)
- **Git** (optional, for cloning the repository)

### Verify Installation
```bash
node --version   # Should be v20.0.0 or higher
npm --version    # Should be 9.0.0 or higher
```

---

## 🚀 Quick Start (All Platforms)

### 1. Extract/Clone the Project
```bash
# If you have a ZIP file
unzip hotelops-platform.zip
cd hotelops-platform

# OR if cloning from Git
git clone https://github.com/your-org/hotelops-platform.git
cd hotelops-platform
```

### 2. Configure Backend
```bash
# Navigate to backend
cd backend

# Copy environment template
# Windows: copy .env.example .env
# macOS/Linux: cp .env.example .env
```

### 3. Start Everything
```bash
# From project root directory
npm start

# OR
npm run dev

# OR explicitly use the Node script
node start.js
```

The startup script will automatically:
- ✅ Kill any existing processes on ports 3001 (backend) and 5173 (frontend)
- ✅ Create `.env` file with defaults if missing
- ✅ Install dependencies for both backend and frontend
- ✅ Start the backend server
- ✅ Wait for backend to be healthy
- ✅ Start the frontend development server
- ✅ Display access information

### 4. Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001/api/v1
- **Login Email**: admin@hotel.com
- **Login Password**: password123

---

## 🪟 Windows-Specific Notes

### Installation
1. Install Node.js from [nodejs.org](https://nodejs.org/) (includes npm)
2. Restart your computer after installation
3. Verify in Command Prompt:
   ```cmd
   node --version
   npm --version
   ```

### Running the Application

**Option 1: Using npm (Recommended)**
```cmd
# Open Command Prompt in the project folder and run:
npm start
```

**Option 2: Using PowerShell**
```powershell
# In PowerShell:
npm start
```

**Option 3: Direct Node**
```cmd
node start.js
```

### Troubleshooting Windows

**Issue**: "node is not recognized"
- **Solution**: Node.js wasn't added to PATH. Restart your computer or add Node.js to PATH manually.

**Issue**: "Permission denied" errors
- **Solution**: Run Command Prompt as Administrator.

**Issue**: Ports already in use
- **Solution**: The startup script automatically kills processes on ports 3001 and 5173. If issues persist:
  ```cmd
  netstat -ano | findstr :3001
  taskkill /PID <PID> /F
  ```

**Issue**: npm install fails
- **Solution**: Clear npm cache and retry:
  ```cmd
  npm cache clean --force
  npm install
  ```

---

## 🍎 macOS-Specific Notes

### Installation
1. Install Node.js from [nodejs.org](https://nodejs.org/)
   - OR using Homebrew: `brew install node`
2. Verify installation:
   ```bash
   node --version
   npm --version
   ```

### Running the Application

```bash
# From project root
npm start

# OR
npm run dev

# OR
node start.js
```

### Troubleshooting macOS

**Issue**: "node: command not found"
- **Solution**: Add Node.js to your shell profile:
  ```bash
  # For Zsh (default on newer Macs):
  echo 'export PATH="/usr/local/bin:$PATH"' >> ~/.zshrc
  source ~/.zshrc
  
  # For Bash:
  echo 'export PATH="/usr/local/bin:$PATH"' >> ~/.bash_profile
  source ~/.bash_profile
  ```

**Issue**: "Permission denied" when running scripts
- **Solution**: Make the script executable:
  ```bash
  chmod +x start.js
  ```

**Issue**: Port 3001 or 5173 already in use
- **Solution**: The startup script should handle this, but if needed:
  ```bash
  lsof -ti :3001 | xargs kill -9
  lsof -ti :5173 | xargs kill -9
  ```

---

## 🐧 Linux-Specific Notes

### Installation (Ubuntu/Debian)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Installation (Fedora/RHEL)
```bash
sudo dnf install nodejs npm
```

### Verify Installation
```bash
node --version
npm --version
```

### Running the Application

```bash
# From project root
npm start

# OR
npm run dev
```

### Troubleshooting Linux

**Issue**: Permission denied
- **Solution**: 
  ```bash
  chmod +x start.js
  sudo apt-get install npm
  ```

**Issue**: Ports already in use
- **Solution**:
  ```bash
  lsof -ti :3001 | xargs kill -9
  lsof -ti :5173 | xargs kill -9
  ```

---

## 📦 Advanced Commands (All Platforms)

### Start Only Backend
```bash
npm run dev:backend
```

### Start Only Frontend
```bash
npm run dev:frontend
```

### Build for Production
```bash
npm run build
```

### Database Management
```bash
# Seed database with sample data
npm run db:seed

# Reset database (WARNING: deletes all data)
npm run db:reset

# Open Prisma Studio (GUI for database)
npm run db:studio
```

### Testing
```bash
# Run all tests
npm run test

# Run only backend tests
npm run test:backend

# Run only frontend tests
npm run test:frontend
```

### Linting
```bash
# Lint all code
npm run lint

# Lint backend
npm run lint:backend

# Lint frontend
npm run lint:frontend
```

### Clean Installation
```bash
npm run clean
npm install
npm start
```

---

## 🐳 Docker Setup (All Platforms)

If you prefer using Docker (same experience across all platforms):

### Prerequisites
- Docker ([Download](https://www.docker.com/products/docker-desktop))
- Docker Compose (included with Docker Desktop)

### Run with Docker
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

---

## 🌍 Deploying to Production

### Render.com (Recommended)
1. Push to GitHub
2. Connect repository to Render
3. Use `render.yaml` for deployment configuration

### Docker Production
```bash
docker build -f docker/Dockerfile -t hotelops:latest .
docker run -e PORT=3001 hotelops:latest
```

### Kubernetes
```bash
kubectl apply -f k8s/
```

---

## 🆘 Common Issues Across All Platforms

### Issue: Dependencies Installation Fails
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install
```

### Issue: Backend Won't Start
1. Check if `.env` file exists in `backend/` folder
2. Verify Node.js version: `node --version` (must be 20+)
3. Check for port conflicts: `lsof -i :3001` (macOS/Linux) or `netstat -ano | findstr :3001` (Windows)

### Issue: Frontend Won't Load
1. Ensure backend is running: Check http://localhost:3001/api/v1/health
2. Check browser console for errors (F12)
3. Try clearing browser cache

### Issue: Database Errors
```bash
cd backend
npx prisma migrate dev
npm run db:seed
```

### Issue: Module Not Found Errors
```bash
# Ensure dependencies are installed
npm install

# Regenerate Prisma client
cd backend && npx prisma generate
```

---

## 📝 Environment Variables

### Backend (.env file)
```env
NODE_ENV=development
PORT=3001
DATABASE_URL=file:./prisma/dev.db
JWT_SECRET=hotelops-dev-secret-key-123
JWT_EXPIRES_IN=7d
GROQ_API_KEY=your_api_key_here
GEMINI_API_KEY=your_gemini_key_here
```

### Frontend (Vite auto-configures)
- Looks for `VITE_API_URL` environment variable
- Defaults to `http://localhost:3001/api/v1` in development

---

## 🔧 Platform-Specific Differences

| Feature | Windows | macOS | Linux |
|---------|---------|-------|-------|
| Node.js Installation | MSI Installer | Homebrew/Installer | apt/dnf/npm |
| Path Separator | `\` | `/` | `/` |
| Line Endings | CRLF | LF | LF |
| Process Killing | taskkill | kill | kill |
| npm Commands | Works natively | Works natively | Works natively |
| shell Execution | cmd.exe | /bin/bash | /bin/bash |

**Good News**: The startup script handles all these differences automatically!

---

## 📚 Additional Resources

- **Node.js Docs**: https://nodejs.org/docs/
- **npm Docs**: https://docs.npmjs.com/
- **React Docs**: https://react.dev/
- **Express Docs**: https://expressjs.com/
- **Prisma Docs**: https://www.prisma.io/docs/

---

## 💡 Tips & Best Practices

1. **Keep Node.js Updated**: Run `npm install -g npm` to update npm
2. **Use nvm (Node Version Manager)** for managing multiple Node versions
3. **Always start fresh**: `npm run clean && npm install` if experiencing issues
4. **Check logs**: Look at server output for error messages
5. **Use Prisma Studio** to inspect/manage your database: `npm run db:studio`

---

## 📞 Getting Help

1. Check the troubleshooting section above
2. Review error messages carefully (they often indicate the solution)
3. Check `backend/server.log` for backend-specific errors
4. Visit the [GitHub Issues](https://github.com/your-org/hotelops-platform/issues) page
5. Consult the main README.md for architecture details

---

**Last Updated**: December 2024
**Compatible Versions**: Windows 10+, macOS 10.15+, Linux (modern distributions)
