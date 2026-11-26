
# Admin Dashboard

Frontend application for Billerpay Attendance Management System.

Built with Next.js, React, TypeScript, and Tailwind CSS.

## Features

- Authentication and session management
- Employee management
- Position management
- Shift and schedule management
- Attendance monitoring
- Leave request management
- Overtime management
- Reports and attendance scoring
- Real-time notifications

## Requirements

- Node.js
- npm
- Running Backend API

## Installation

```bash
npm install
```

## Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Replace the URL with your deployed API address in production.

## Development

```bash
npm run dev
```

## Production Build

```bash
npm run build
npm run start
```

## Deployment

This application is configured for deployment on Vercel.

Set the Vercel Root Directory to:

```text
admin
```

Configure the required environment variables in Vercel.
