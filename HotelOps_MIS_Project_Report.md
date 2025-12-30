# HotelOps Management Platform
## MIS Course Project Report

---

## 1. Executive Summary

This report documents the development of **HotelOps**, a full-stack hotel operations management information system designed to streamline daily hotel operations including guest management, room bookings, housekeeping coordination, inventory tracking, and AI-powered customer service. The system demonstrates the practical application of Management Information Systems (MIS) concepts including database design, user authentication, role-based access control, and integration of artificial intelligence for business process optimization.

---

## 2. Project Overview

### 2.1 Project Objectives
- Develop a centralized platform for hotel operational management
- Implement real-time data tracking across multiple departments
- Integrate AI capabilities for automated customer service responses
- Create role-based access control for different staff levels
- Generate analytics and reporting for management decision-making

### 2.2 System Scope
The HotelOps platform covers the following functional areas:

| Module | Description | Target Users |
|--------|-------------|--------------|
| Dashboard | Real-time overview of hotel operations | All Staff |
| Bookings | Reservation management and room allocation | Front Desk, Managers |
| Guests | Guest profile and history management | Front Desk, Managers |
| Housekeeping | Room cleaning schedules and task assignment | Housekeeping Staff, Managers |
| Inventory | Supply tracking and restocking alerts | Housekeeping, Managers |
| Analytics | Occupancy rates, revenue trends, performance metrics | Managers, Admin |
| AI Chat | AI-powered assistant for operational queries | All Staff |

---

## 3. Technology Stack

### 3.1 Architecture Overview
The system follows a **three-tier architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION TIER                        │
│                   (React.js Frontend)                        │
│                   http://localhost:5173                      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     APPLICATION TIER                         │
│                  (Node.js/Express Backend)                   │
│                   http://localhost:3001                      │
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ Auth Module │  │ RBAC Module │  │ AI Integration      │  │
│  │ (JWT)       │  │ (Roles)     │  │ (Groq LLama 3.3)    │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                       DATA TIER                              │
│                   (SQLite Database)                          │
│                   Managed by Prisma ORM                      │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Technology Components

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | React 18 | User interface library |
| | TypeScript | Type-safe JavaScript |
| | Vite | Build tool and dev server |
| | Zustand | State management |
| | Axios | HTTP client for API calls |
| | React Router | Client-side routing |
| **Backend** | Node.js | JavaScript runtime |
| | Express.js | Web application framework |
| | TypeScript | Type-safe development |
| | Prisma | Object-Relational Mapping (ORM) |
| | JSON Web Tokens (JWT) | Authentication |
| | bcryptjs | Password hashing |
| | Zod | Schema validation |
| **Database** | SQLite | Relational database |
| **AI Integration** | Groq API | Large Language Model provider |
| | LLama 3.3 70B | AI model for chat responses |

---

## 4. Database Design

### 4.1 Entity-Relationship Model

The database consists of the following core entities:

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│    Hotel     │───────│    Room      │───────│  RoomType    │
└──────────────┘       └──────────────┘       └──────────────┘
       │                      │
       │                      │
       ▼                      ▼
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│    User      │       │   Booking    │───────│    Guest     │
│  (Staff)     │       └──────────────┘       └──────────────┘
└──────────────┘              │
       │                      │
       │                      ▼
       │               ┌──────────────┐
       │               │RoomAllocation│
       │               └──────────────┘
       │
       ▼
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│ AIConversation│       │Housekeeping  │       │  Inventory   │
│              │       │    Task      │       │    Item      │
└──────────────┘       └──────────────┘       └──────────────┘
```

### 4.2 Key Tables

| Table | Primary Key | Description | Key Relationships |
|-------|-------------|-------------|-------------------|
| Hotel | id (UUID) | Hotel property information | One-to-Many with Rooms, Users |
| User | id (UUID) | Staff accounts and roles | Belongs to Hotel |
| Guest | id (UUID) | Customer profiles | One-to-Many with Bookings |
| RoomType | id (UUID) | Room categories (Standard, Deluxe, Suite) | One-to-Many with Rooms |
| Room | id (UUID) | Individual room units | Belongs to RoomType, Hotel |
| Booking | id (UUID) | Reservation records | Belongs to Guest, Hotel |
| RoomAllocation | id (UUID) | Room-Booking assignments | Links Room and Booking |
| HousekeepingTask | id (UUID) | Cleaning task records | Belongs to Room, assigned_to User |
| InventoryItem | id (UUID) | Supply tracking | Belongs to Hotel |
| AIConversation | id (UUID) | AI chat session logs | Belongs to User |

### 4.3 User Roles (Role-Based Access Control)

| Role | Access Level | Permissions |
|------|--------------|-------------|
| ADMIN | Full | All system features, user management, analytics |
| MANAGER | High | Booking management, staff oversight, reports |
| FRONT_DESK | Medium | Guest check-in/out, booking modifications |
| HOUSEKEEPING | Limited | Task management, room status updates |
| MAINTENANCE | Limited | Maintenance task management |

---

## 5. Key Features Implemented

### 5.1 Authentication System
- **JWT-Based Authentication**: Secure token-based login system
- **Password Hashing**: bcrypt algorithm with salt rounds
- **Session Management**: 7-day token expiration with refresh capability
- **Protected Routes**: Middleware-based route protection

### 5.2 Role-Based Access Control (RBAC)
- Hierarchical permission system
- Route-level access restrictions
- Dynamic UI rendering based on user role

### 5.3 AI-Powered Chat Assistant
- Integration with Groq's LLama 3.3 70B model
- Context-aware responses for hotel operations
- Conversation history tracking in database
- Fallback mechanism for API failures

### 5.4 Real-Time Dashboard
- Occupancy rate visualization
- Today's check-ins/check-outs
- Pending housekeeping tasks
- Revenue summary

### 5.5 Analytics Module
- Weekly occupancy trends
- Room type performance comparison
- Booking source analysis
- Daily metrics tracking

---

## 6. Challenges Encountered and Solutions

### 6.1 Database Compatibility Issues

**Problem**: The original system was designed for PostgreSQL which supports native ENUM types. SQLite (used for local development) does not support ENUMs.

**Solution**: 
- Replaced PostgreSQL ENUM types with string-based role definitions
- Created TypeScript type aliases to maintain type safety
- Modified all RBAC middleware to use string literals instead of Prisma enums

**Code Example (Before)**:
```typescript
import { UserRole } from '@prisma/client';
rbac(['UserRole.ADMIN', 'UserRole.MANAGER'])
```

**Code Example (After)**:
```typescript
type UserRole = 'ADMIN' | 'MANAGER' | 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE';
rbac(['ADMIN', 'MANAGER'])
```

### 6.2 Silent Application Crashes (Critical Issue)

**Problem**: The backend server would start but immediately crash in a loop due to a misconfigured AI client. The frontend would timeout waiting for responses, making debugging difficult.

**Root Cause Analysis**:
1. The Gemini AI client was being initialized at module load time
2. If the API key was missing, the initialization threw an error
3. This crashed the entire application before it could start listening for requests
4. The crash happened so fast that error logs were not visible

**Solution**: Implemented "lazy loading" pattern for AI clients

**Code Example**:
```typescript
// BEFORE (Crashes on import if API key missing)
export class GeminiClient {
    private model = getGeminiModel(GEMINI_MODELS.PRIMARY); // Throws error!
}

// AFTER (Only fails when actually used)
export class GeminiClient {
    private model: GenerativeModel | null = null;
    
    private getModel(): GenerativeModel {
        if (!this.model) {
            try {
                this.model = getGeminiModel(GEMINI_MODELS.PRIMARY);
            } catch (e) {
                console.error("Gemini not configured:", e);
                throw e;
            }
        }
        return this.model;
    }
}
```

### 6.3 API Timeout Issues

**Problem**: Frontend API calls were hanging for 30 seconds before failing, creating poor user experience.

**Solution**: 
- Reduced axios timeout from 30,000ms to 5,000ms
- Added timeout configuration to AI service clients
- Implemented proper error messages for timeout scenarios

### 6.4 Stale Authentication Tokens

**Problem**: After database reseeding, old JWT tokens remained valid but referenced non-existent user IDs, causing backend errors.

**Solution**: 
- Added database verification in authentication middleware
- Token validation now checks if user still exists in database
- Clear localStorage tokens on login page mount

### 6.5 Environment Configuration

**Problem**: Missing or misconfigured environment variables caused cryptic errors.

**Solution**: 
- Created comprehensive `.env` template
- Implemented Zod schema validation for environment variables
- Added startup validation with clear status reporting

---

## 7. System Validation and Testing

### 7.1 Backend API Testing
All API endpoints were tested using curl commands:

```bash
# Health Check
curl http://localhost:3001/api/v1/health
# Response: {"status":"ok","timestamp":"2025-12-10T13:21:58.531Z"}

# Authentication
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hotel.com","password":"password123"}'
# Response: {"success":true,"data":{"token":"eyJhbG..."}}
```

### 7.2 Frontend Verification
All pages were verified for functionality:

| Page | Status | Notes |
|------|--------|-------|
| Login | ✅ Working | JWT authentication functional |
| Dashboard | ✅ Working | Real-time metrics display |
| Bookings | ✅ Working | CRUD operations verified |
| Guests | ✅ Working | Profile management functional |
| Housekeeping | ✅ Working | Task assignment working |
| Inventory | ✅ Working | Stock tracking operational |
| Analytics | ✅ Working | Charts and metrics displaying |
| AI Chat | ✅ Working | Groq integration responding |

---

## 8. Security Measures

### 8.1 Authentication Security
- Passwords hashed using bcrypt with 12 salt rounds
- JWT tokens with configurable expiration
- HTTP-only considerations for token storage

### 8.2 Authorization Security
- Role-based middleware on all protected routes
- Hierarchical permission checking
- API key storage in environment variables (not in code)

### 8.3 Input Validation
- Zod schema validation on all API inputs
- SQL injection prevention through Prisma ORM
- Request body sanitization

---

## 9. Deployment Architecture

### 9.1 Development Environment
```
Operating System: macOS
Node.js Version: v24.11.1
Package Manager: npm
Database: SQLite (file-based)
```

### 9.2 Startup Script
A robust startup script (`start.sh`) was created to ensure reliable application launch:

```bash
#!/bin/bash
# Key features:
# 1. Kills existing processes to prevent port conflicts
# 2. Validates environment configuration
# 3. Starts backend and waits for health check
# 4. Only starts frontend after backend is confirmed healthy
# 5. Logs errors automatically if startup fails
```

---

## 10. Project File Structure

```
hotelops-platform/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment, database, AI configs
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # Auth, RBAC, error handling
│   │   ├── routes/          # API route definitions
│   │   ├── services/        # Business logic, AI clients
│   │   ├── types/           # TypeScript type definitions
│   │   ├── utils/           # Helper functions
│   │   ├── app.ts           # Express application setup
│   │   └── server.ts        # Server entry point
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   └── seed.ts          # Database seeding script
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # API client configuration
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page components
│   │   ├── store/           # Zustand state management
│   │   ├── types/           # TypeScript definitions
│   │   └── App.tsx          # Main application component
│   └── package.json
└── start.sh                  # Automated startup script
```

---

## 11. Lessons Learned

### 11.1 Technical Lessons
1. **Lazy Loading**: Optional services should be initialized on-demand, not at import time
2. **Error Visibility**: Always implement comprehensive logging and health checks
3. **Database Portability**: Design with multiple database backends in mind
4. **Timeout Configuration**: Set appropriate timeouts at all network boundaries

### 11.2 Project Management Lessons
1. **Incremental Testing**: Test each component before integration
2. **Configuration Management**: Centralize and validate all configuration
3. **Documentation**: Maintain clear documentation for debugging

---

## 12. Future Enhancements

| Enhancement | Description | Priority |
|-------------|-------------|----------|
| Payment Integration | Add payment processing for bookings | High |
| Mobile App | React Native mobile application | Medium |
| Email Notifications | Automated booking confirmations | Medium |
| Multi-property Support | Manage multiple hotels | Low |
| Advanced Analytics | Machine learning for demand forecasting | Low |

---

## 13. Conclusion

The HotelOps Management Platform successfully demonstrates the practical application of MIS concepts in a real-world hospitality context. The project showcases:

- **System Integration**: Connecting frontend, backend, database, and AI services
- **Security Implementation**: Authentication and authorization best practices
- **Problem-Solving**: Debugging complex distributed system issues
- **Modern Development**: Using current industry-standard technologies

The challenges encountered, particularly the silent crash loop issue, provided valuable learning experiences in system debugging and defensive programming practices.

---

## 14. Appendices

### Appendix A: Default Login Credentials
```
Email: admin@hotel.com
Password: password123
Role: ADMIN
```

### Appendix B: API Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/login | User authentication |
| POST | /api/v1/auth/register | User registration |
| GET | /api/v1/health | System health check |
| GET | /api/v1/bookings | List all bookings |
| POST | /api/v1/bookings | Create new booking |
| GET | /api/v1/guests | List all guests |
| GET | /api/v1/rooms | List all rooms |
| GET | /api/v1/housekeeping | List housekeeping tasks |
| GET | /api/v1/inventory | List inventory items |
| GET | /api/v1/analytics/occupancy | Occupancy analytics |
| POST | /api/v1/ai/chat | AI chat interaction |

### Appendix C: Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| NODE_ENV | Environment (development/production) | Yes |
| PORT | Server port number | Yes |
| DATABASE_URL | Database connection string | Yes |
| JWT_SECRET | Secret key for JWT signing | Yes |
| JWT_EXPIRES_IN | Token expiration period | Yes |
| GROQ_API_KEY | Groq AI API key | Yes |
| GEMINI_API_KEY | Google Gemini API key | No |

---

**Report Prepared**: December 2024  
**Project Duration**: Development Phase  
**Technology Focus**: Management Information Systems  
