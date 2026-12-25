# Testing Guide

HookRelay uses **Vitest**, **Supertest**, and **React Testing Library** with a separate PostgreSQL test database (`TEST_DATABASE_URL`).

## Test Suites
- **Backend Unit Tests (`server/tests/unit/delivery.unit.test.ts`):**
  - Exponential backoff delay calculations
  - Retryable HTTP status classification (`5xx`, `408`, `429`, network vs permanent `4xx`)
  - Workspace RBAC hierarchy (`OWNER > ADMIN > DEVELOPER > VIEWER`)
- **Backend Integration Tests (`server/tests/integration/api.integration.test.ts`, `saas.integration.test.ts`, `e2e_journey.test.ts`):**
  - Registration, login, logout, session restoration, profile updates, avatar & project image uploads
  - Mocked Google OAuth 2.0 ID token verification, new user workspace creation, duplicate email protection, unlink restriction
  - Project CRUD, favorites, archive/restore, saved filters, CSV export
  - Webhook ingestion, `processDelivery`, retries, manual replay, PostgreSQL analytics, multi-tenant workspace isolation
  - Contact form spam protection, support tickets, `SUPPORT_ADMIN` RBAC, `/api/health`
- **Frontend Component Tests (`client/src/tests/app.test.tsx`):**
  - Theme switching & `localStorage` persistence
  - 3D `SceneFallback` rendering & interactive node selection

## Running Tests

```bash
# Ensure TEST_DATABASE_URL has migrations applied
cd server && DATABASE_URL="$TEST_DATABASE_URL" npx prisma migrate deploy

# Run backend tests
npm test

# Run frontend tests
npm run test:client
```
