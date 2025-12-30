# HotelOps Management Platform

A production-ready hotel operations management platform with React frontend, Node.js/Express backend, PostgreSQL database, and Google Gemini AI integration.

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local development)
- GEMINI_API_KEY (get from [Google AI Studio](https://aistudio.google.com/))

### 1. Clone and Setup
```bash
git clone https://github.com/your-org/hotelops-platform.git
cd hotelops-platform

# Copy environment template
cp backend/.env.example backend/.env
# Edit backend/.env and add your GEMINI_API_KEY
```

### 2. Start with Docker Compose
```bash
# Start all services (postgres, backend, frontend)
docker-compose up -d

# Wait for services to be healthy (~30 seconds)
docker-compose logs -f backend
```

### 3. Seed the Database
```bash
docker-compose exec backend npm run prisma:seed
```

### 4. Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001/api/v1
- **Prisma Studio**: `docker-compose exec backend npx prisma studio`

### 5. Login
```
Email: admin@hotel.com
Password: password123
```

---

## Developer Checklist

### Local Development (without Docker)

```bash
# Terminal 1: Start PostgreSQL
docker-compose up -d postgres

# Terminal 2: Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev

# Terminal 3: Frontend
cd frontend
npm install
npm run dev
```

### Database Commands
```bash
cd backend

# Generate Prisma client after schema changes
npx prisma generate

# Create and apply migration
npx prisma migrate dev --name <migration_name>

# Apply migrations (production)
npx prisma migrate deploy

# Seed database
npm run prisma:seed

# View database in browser
npx prisma studio
```

### Running Tests
```bash
# Backend unit tests
cd backend && npm run test:unit

# Backend integration tests
cd backend && npm run test:integration

# Frontend E2E tests (requires backend running)
cd frontend && npm run test:e2e
```

### Building for Production
```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

---

## Project Structure

```
hotelops-platform/
├── backend/                # Express API server
│   ├── src/
│   │   ├── config/        # Configuration
│   │   ├── controllers/   # Route handlers
│   │   ├── middleware/    # Express middleware
│   │   ├── routes/        # API routes
│   │   ├── schemas/       # Zod validation
│   │   ├── services/      # Business logic
│   │   │   └── ai/        # Gemini integration
│   │   ├── types/         # TypeScript types
│   │   └── utils/         # Utilities
│   ├── prisma/            # Database schema & migrations
│   └── tests/             # Test suites
├── frontend/              # React + Vite application
│   ├── src/
│   │   ├── api/           # API client
│   │   ├── components/    # UI components
│   │   ├── pages/         # Page components
│   │   ├── stores/        # Zustand stores
│   │   └── types/         # TypeScript types
│   └── tests/             # E2E tests
├── docker/                # Docker configs
├── k8s/                   # Kubernetes manifests
├── docs/                  # Documentation
└── docker-compose.yml     # Local dev environment
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | User login |
| GET | `/api/v1/auth/me` | Get current user |
| GET | `/api/v1/bookings` | List bookings |
| POST | `/api/v1/bookings` | Create booking |
| PATCH | `/api/v1/bookings/:id/allocate` | Allocate room |
| PATCH | `/api/v1/bookings/:id/checkin` | Check-in guest |
| GET | `/api/v1/rooms` | List rooms |
| GET | `/api/v1/housekeeping/tasks` | List tasks |
| POST | `/api/v1/analytics/occupancy` | Occupancy metrics |
| POST | `/api/v1/ai/chat` | AI chat |
| DELETE | `/api/v1/guests/:id/data` | GDPR deletion |

See `docs/openapi.yaml` for full API specification.

---

## Technology Stack

- **Frontend**: React 18.2, TypeScript 5.x, Vite, TailwindCSS 3.4, shadcn/ui, Zustand
- **Backend**: Node.js 20.x, TypeScript, Express 4.18, Prisma ORM, Zod
- **Database**: PostgreSQL 15 with pg_trgm and uuid-ossp extensions
- **AI**: Google Gemini via @google/generative-ai SDK
- **DevOps**: Docker, GitHub Actions, Kubernetes

---

## License

MIT
