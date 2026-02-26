# TaskFlow — Task Management Application

A production-ready, security-first full-stack task management application built with Next.js 14, Prisma ORM, and JWT authentication.

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | SQLite via Prisma ORM (PostgreSQL-compatible) |
| Auth | JWT + HTTP-only Cookies |
| Encryption | AES-256-GCM (Node.js `crypto`) |
| Validation | Zod |
| Styling | Tailwind CSS |

## 🔐 Security Features

- **Password Hashing**: bcrypt with 12 salt rounds
- **JWT Authentication**: HTTP-only, Secure, SameSite=Lax cookies (7-day expiry)
- **AES-256-GCM Encryption**: Task descriptions encrypted at rest with random IV + auth tag
- **Input Validation**: Zod schemas on every API endpoint
- **User Isolation**: All queries scoped to authenticated user via `userId` constraint
- **Timing Attack Prevention**: Consistent bcrypt timing regardless of user existence
- **Edge Middleware**: JWT validation at the Edge before routes are served

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.ts   # POST /api/auth/register
│   │   │   ├── login/route.ts      # POST /api/auth/login
│   │   │   ├── logout/route.ts     # POST /api/auth/logout
│   │   │   └── me/route.ts         # GET  /api/auth/me
│   │   └── tasks/
│   │       ├── route.ts            # GET/POST /api/tasks
│   │       └── [id]/route.ts       # GET/PUT/DELETE /api/tasks/:id
│   ├── dashboard/page.tsx          # Protected task dashboard
│   ├── login/page.tsx              # Login form
│   ├── register/page.tsx           # Registration form
│   └── layout.tsx
├── lib/
│   ├── auth.ts                     # JWT + bcrypt utilities
│   ├── db.ts                       # Prisma singleton
│   ├── encryption.ts               # AES-256-GCM
│   ├── logger.ts                   # JSON file logger
│   └── validation.ts               # Zod schemas
└── middleware.ts                   # Edge JWT guard
prisma/
└── schema.prisma                   # User + Task models
```

## 🛠️ Setup

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Push schema to database (creates SQLite file)
npx prisma db push

# Start development server
npm run dev

# Production build
npm run build && npm start
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="your-32-char-minimum-secret"
ENCRYPTION_KEY="your-encryption-passphrase"
NEXTAUTH_SECRET="your-nextauth-secret"
```

### Switching to PostgreSQL

1. Change `prisma/schema.prisma` provider from `sqlite` to `postgresql`
2. Update `DATABASE_URL` to your PostgreSQL connection string
3. Run `npx prisma db push`

## 📡 API Reference

See [API_DOCS.md](./API_DOCS.md) for full endpoint documentation.

### Quick Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Create account |
| POST | `/api/auth/login` | ❌ | Login & get cookie |
| POST | `/api/auth/logout` | ✅ | Clear auth cookie |
| GET | `/api/auth/me` | ✅ | Current user info |
| GET | `/api/tasks` | ✅ | List tasks (paginated) |
| POST | `/api/tasks` | ✅ | Create task |
| GET | `/api/tasks/:id` | ✅ | Get single task |
| PUT | `/api/tasks/:id` | ✅ | Update task |
| DELETE | `/api/tasks/:id` | ✅ | Delete task |

### Query Parameters (GET /api/tasks)

| Param | Type | Description |
|-------|------|-------------|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10, max: 100) |
| `status` | string | Filter by: `pending`, `in-progress`, `completed` |
| `search` | string | Search by title (case-insensitive) |

## 🗃️ Data Models

### User
```typescript
{
  id: string       // cuid
  email: string    // unique
  passwordHash: string
  createdAt: Date
  updatedAt: Date
}
```

### Task
```typescript
{
  id: string       // cuid
  title: string
  description: string        // decrypted for API responses
  encryptedPayload: string   // AES-256-GCM encrypted description
  status: 'pending' | 'in-progress' | 'completed'
  userId: string
  createdAt: Date
  updatedAt: Date
}
```
