# 🚀 HotelOps Platform - Start Here

Welcome! HotelOps is now **fully cross-platform compatible** and runs on Windows, macOS, and Linux.

---

## ⚡ Quick Start (1 minute)

```bash
npm start
```

That's it! The application will start automatically.

Access it at: **http://localhost:5173**

Login with:
- Email: `admin@hotel.com`
- Password: `password123`

---

## 📚 Documentation Guide

### For First-Time Users
**Read:** [QUICK_START.md](QUICK_START.md) (5 minutes)
- Node.js installation instructions
- 3-step setup process
- Troubleshooting quick reference

### For Detailed Setup & Troubleshooting
**Read:** [README_CROSS_PLATFORM.md](README_CROSS_PLATFORM.md) (30 minutes)
- Platform-specific sections (Windows/macOS/Linux)
- Advanced commands
- Comprehensive troubleshooting
- Deployment options

### For Feature Overview
**Read:** [GET_STARTED.md](GET_STARTED.md) (10 minutes)
- What's included
- Available commands
- Access points

### For Technical Details
**Read:** [CROSS_PLATFORM_IMPLEMENTATION.md](CROSS_PLATFORM_IMPLEMENTATION.md)
- Architecture details
- How it works
- Implementation specifics

### For Original Docs
**Read:** [README.md](README.md)
- Original project documentation
- API endpoints
- Technology stack

---

## 🎯 Choose Your Path

### 👤 I Just Want to Use HotelOps
1. Install Node.js from https://nodejs.org/
2. Run `npm start`
3. Open http://localhost:5173
4. Done! 🎉

### 👨‍💻 I Want to Develop/Modify HotelOps
1. Open `hotelops-platform.code-workspace` in VS Code
2. Run `npm start`
3. Edit code - changes auto-reload
4. See [README.md](README.md) for architecture

### 🚀 I Want to Deploy HotelOps
1. See [README_CROSS_PLATFORM.md](README_CROSS_PLATFORM.md#-deploying-to-production)
2. Options: Docker, Render.com, Kubernetes, or traditional hosting

---

## 🔧 What's Included

### Startup Scripts
- **start.js** - Universal Node.js startup (works everywhere)
- **start-windows.bat** - Windows batch wrapper
- **start-unix.sh** - macOS/Linux shell wrapper

### Documentation (800+ lines!)
- **QUICK_START.md** - Quick 3-step setup
- **README_CROSS_PLATFORM.md** - Comprehensive guide
- **CROSS_PLATFORM_IMPLEMENTATION.md** - Technical details
- **GET_STARTED.md** - Feature overview

### Configuration
- **package.json** - Unified npm scripts
- **hotelops-platform.code-workspace** - VS Code integration

---

## ✨ What's Automatic

When you run `npm start`:

✅ Detects your OS (Windows/macOS/Linux)  
✅ Kills old processes on ports 3001 & 5173  
✅ Creates `.env` file with defaults  
✅ Installs dependencies if needed  
✅ Starts backend server  
✅ Verifies backend is healthy  
✅ Starts frontend dev server  
✅ Shows access information  

**Zero configuration needed!**

---

## 📱 Access Points

After `npm start`:

| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:5173 |
| **Backend API** | http://localhost:3001/api/v1 |
| **Health Check** | http://localhost:3001/api/v1/health |
| **Database GUI** | `npm run db:studio` |

---

## 🛠️ Common Commands

```bash
npm start                 # Start everything
npm run dev:backend      # Backend only
npm run dev:frontend     # Frontend only
npm run build            # Build for production
npm run db:seed          # Add sample data
npm run db:reset         # Reset database
npm run db:studio        # Database GUI
npm run test             # Run tests
npm run lint             # Check code
npm run clean            # Clean install
```

---

## 💡 Tips

1. **First time?** → Read [QUICK_START.md](QUICK_START.md)
2. **Need help?** → See [README_CROSS_PLATFORM.md](README_CROSS_PLATFORM.md)
3. **Windows user?** → Double-click `start.bat`
4. **macOS/Linux?** → Run `./start-unix.sh` or `npm start`
5. **Want to see code?** → Open in VS Code with the `.code-workspace` file

---

## ✅ Requirements

- **Node.js 20+** (Download from https://nodejs.org/)
- **npm 9+** (comes with Node.js)
- **Modern browser** (Chrome, Safari, Firefox, Edge)

---

## 🆘 Troubleshooting

### "Node.js not found"
→ Install from https://nodejs.org/

### "Port already in use"
→ Script auto-kills old processes

### "npm install fails"
→ Run `npm cache clean --force && npm install`

### "Still stuck?"
→ See [README_CROSS_PLATFORM.md#-common-issues-across-all-platforms](README_CROSS_PLATFORM.md#-common-issues-across-all-platforms)

---

## 📞 Need More Help?

- **QUICK_START.md** - Basic setup & quick troubleshooting
- **README_CROSS_PLATFORM.md** - Detailed platform-specific guides
- **CROSS_PLATFORM_IMPLEMENTATION.md** - How it all works
- **README.md** - Original project documentation

---

## 🎉 Ready?

```bash
npm start
```

Enjoy HotelOps! 🚀

---

**Status**: ✅ Complete and tested on Windows, macOS, and Linux  
**Last Updated**: December 30, 2024  
**Version**: 1.0.0 Cross-Platform Edition
