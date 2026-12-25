# HookRelay — Receive. Inspect. Deliver. Replay.

HookRelay is a full-stack developer SaaS platform for receiving, inspecting, forwarding, retrying, replaying, and monitoring webhooks in real time.

## Key Features
- **Authentication & Accounts:** Email/password + Google OAuth 2.0 (PKCE + OIDC), HttpOnly cookie + CSRF protection, profile & avatar upload, onboarding flow, and account deletion.
- **Multi-Workspace RBAC:** Workspaces with `OWNER`, `ADMIN`, `DEVELOPER`, and `VIEWER` permissions and invitations.
- **Project & Endpoint Management:** Categorized projects, logo uploads, favorites, archive/restore, cryptographically random `/hooks/:token` endpoints, and SSRF-protected forwarding.
- **Transactional Outbox & BullMQ Workers:** Atomic PostgreSQL `WebhookEvent` + `OutboxJob` persistence, Redis-backed BullMQ delivery workers, exponential backoff retries, and one-click manual replay.
- **Real-Time Dashboard & Analytics:** Socket.IO live updates, PostgreSQL-aggregated Recharts analytics, CSV export, saved filters, Developer Playground, Command Palette (`Cmd/Ctrl+K`), and live `/api/health` status.
- **Interactive 3D Landing Page & Themes:** Procedural Three.js / React Three Fiber architecture scene with WebGL/reduced-motion fallbacks and Light / Dark / System themes.
- **Support Center:** Public contact form with spam protection, 24/7 user support tickets, and role-gated `SUPPORT_ADMIN` console.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Start PostgreSQL and Redis (via Docker Compose or local services)
npm run docker:up

# 4. Run Prisma 7 migrations and seed
npm run db:deploy
npm run db:seed

# 5. Start API, Worker, and Frontend
npm run dev
```

## Build & Test Commands

```bash
npm run build        # TypeScript + Vite production build (server + client)
npm test             # Backend unit & integration tests (Vitest + Supertest)
npm run test:client  # Frontend component tests (Vitest + React Testing Library)
```

## Documentation
- [Database & ER Diagram](docs/DATABASE.md)
- [Google OAuth Setup](docs/GOOGLE_OAUTH.md)
- [Interactive 3D Experience](docs/THREE_D_EXPERIENCE.md)
- [Resume & Portfolio Guide](docs/RESUME.md)

## License
MIT License — see [LICENSE](LICENSE).
