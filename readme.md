
# Billerpay Attendance Management System

An integrated attendance management system developed for Billerpay.

The project uses a monorepo architecture containing separate
frontend and backend applications.

## Project Structure

```text
billerpay-attendance/
├── admin/       # Next.js Admin Dashboard
├── api/         # NestJS REST API
├── employe/     # Employee Application (planned)
├── docs/        # Project Documentation
└── README.md
```

## Applications

| Application | Technology | Status |
|---|---|---|
| Admin Dashboard | Next.js | In Development |
| Backend API | NestJS | In Development |
| Employee App | Next.js | Planned |

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend
- NestJS
- Prisma ORM 7
- PostgreSQL
- Redis
- Socket.IO

## Requirements

- Node.js
- npm
- PostgreSQL
- Redis

## Getting Started

Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
cd billerpay-attendance
```

Install dependencies:

```bash
cd admin
npm install

cd ../api
npm install
```

Configure environment variables:

- `admin/.env.local`
- `api/.env`

Use the corresponding `.env.example` files
as configuration references.

## Running the Applications

### Admin Dashboard

```bash
cd admin
npm run dev
```

### Backend API

```bash
cd api
npm run start:dev
```

## Deployment

- Admin Dashboard: Vercel
- Backend API: Deploy to a Node.js hosting platform
- Database: PostgreSQL hosting
- Cache and Session Storage: Redis hosting

See `docs/deployment.md` for deployment instructions.

## Documentation

- [Admin Dashboard](admin/README.md)
- [Backend API](api/README.md)
- [Employee Application](employe/README.md)

## License

UNLICENSED
