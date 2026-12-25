# Deployment & Infrastructure Guide

## Prerequisites
- Node.js 20+
- PostgreSQL 16+
- Redis 7+ (for BullMQ queues and Socket.IO pub/sub)

## Environment Variables
Configure `server/.env` from `server/.env.example` and `client/.env` from `client/.env.example`:
- **Database:** `DATABASE_URL` (PostgreSQL connection string)
- **Queue:** `REDIS_URL` (Redis connection string)
- **Auth:** `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `PUBLIC_BASE_URL`
- **Google OAuth:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- **Storage & Security:** `UPLOAD_DIRECTORY` (mount persistent volume in production), `ALLOW_LOCAL_DESTINATIONS=false`
- **Support:** `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `SUPPORT_AVAILABILITY`

## Docker Compose (PostgreSQL + Redis)

```bash
npm run docker:up
npm run db:deploy
npm run db:seed
```

## Production Build & Start

```bash
npm install
npm run db:generate
npm run build

# Start API server
npm --workspace=server run start

# Start BullMQ delivery worker (separate process)
npm --workspace=server run worker:start
```

Serve `client/dist` via Nginx, Vercel, Cloudflare Pages, or an express static host over HTTPS.
