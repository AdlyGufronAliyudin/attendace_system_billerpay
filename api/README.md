
# Backend API

Backend service for Billerpay Attendance Management System.

Built with NestJS, Prisma ORM 7, PostgreSQL, Redis, and Socket.IO.

## Architecture

- NestJS REST API
- Prisma ORM for database access
- PostgreSQL for persistent data
- Redis for session management
- JWT authentication
- Socket.IO for real-time communication

## Requirements

- Node.js
- npm
- PostgreSQL
- Redis

## Installation

```bash
npm install
```

## Environment Variables

Create `.env` based on `.env.example`.

Required configuration:

```env
DATABASE_URL="your_postgresql_connection_string"
REDIS_URL="your_redis_connection_string"

JWT_ACCESS_SECRET="your_access_secret"
ADMIN_ORIGIN="http://localhost:3000"
```

Use strong, unique secrets in production.

## Database Setup

Generate Prisma Client:

```bash
npx prisma generate
```

Apply database migrations:

```bash
npx prisma migrate deploy
```

Run development seed:

```bash
npm run db:seed
```

Only run seed against a database intended for test data.

## Development

```bash
npm run start:dev
```

## Production

```bash
npm run build
npm run start:prod
```

## Testing

```bash
npm run test
npm run test:e2e
```

## Deployment

Deploy as a Node.js application on a hosting platform
that supports persistent server processes and WebSocket connections.

Configure production environment variables before deployment.
