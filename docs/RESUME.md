# HookRelay — Resume & Portfolio Guide

## 1. Short Project Description
HookRelay (**Receive. Inspect. Deliver. Replay.**) is a full-stack webhook management, inspection, forwarding, monitoring, and replay SaaS platform built with React 19, TypeScript, Express, PostgreSQL, Prisma ORM 7, Redis + BullMQ, Socket.IO, Three.js, and Google OAuth 2.0.

## 2. Technology Stack
- **Frontend:** React 19, TypeScript, Vite, React Router, Axios, Plain CSS + CSS Variables, Recharts, Lucide React, Socket.IO Client, Three.js / React Three Fiber / Drei.
- **Backend:** Node.js, Express (ESM), TypeScript, Zod, JWT + HttpOnly Cookies, CSRF protection, bcrypt, Multer, Google OAuth 2.0 / OIDC (`google-auth-library`), Socket.IO.
- **Database & Queues:** PostgreSQL (JSONB + raw SQL aggregations), Prisma ORM 7 (`@prisma/adapter-pg`), Redis, BullMQ, Transactional Outbox.
- **Testing & Infra:** Vitest, Supertest, React Testing Library, Docker Compose, npm workspaces, MIT License.

## 3. Main Engineering Challenges
1. **Preventing Event Loss (Transactional Outbox):** Persisting incoming `WebhookEvent` rows alongside `OutboxJob` rows inside a single PostgreSQL transaction, with a worker outbox flusher that recovers pending jobs if Redis is temporarily unavailable.
2. **SSRF & Webhook Security:** Restricting private/loopback destination URLs by default, disabling HTTP redirects during forwarding, redacting sensitive headers, and enforcing body size limits and rate limiting.
3. **Secure Multi-Provider Auth:** Supporting both email/password and Google OAuth 2.0 (Authorization Code + PKCE + state/nonce verification + HttpOnly cookies + CSRF tokens) without silent account takeover.
4. **Performant 3D Landing Experience:** Lazy-loading React Three Fiber with `IntersectionObserver` off-screen pause, `prefers-reduced-motion` detection, and an interactive SVG/CSS fallback when WebGL is unavailable.

## 4. Database Design Explanation
Uses 20 PostgreSQL models managed via incremental Prisma 7 migrations: `User`, `AccountIdentity`, `UserPreference`, `Workspace`, `WorkspaceMember`, `WorkspaceInvitation`, `Project`, `ProjectFavorite`, `RecentProject`, `SavedFilter`, `Endpoint`, `WebhookEvent` (JSONB), `DeliveryAttempt`, `OutboxJob`, `Notification`, `SupportTicket`, `SupportMessage`, `ContactSubmission`, `ActivityLog`, and `UploadedAsset`.

## 5. Background Processing Architecture
Incoming webhooks write to `webhook_events` + `outbox_jobs` atomically, enqueue into BullMQ (`hookrelay-deliveries`), and are processed concurrently by `deliveryWorker.ts` with exponential backoff (`baseDelay * 2^(attempt-1)`) for 5xx/408/429/network errors.

## 6. Real-Time Communication
Socket.IO authenticates connections via JWT, verifies `WorkspaceMember` records before joining `workspace:<id>` rooms, and broadcasts `event:updated`, `project:updated`, and `notification:new` events via Redis pub/sub.

## 7. Resume Bullet Points
- Engineered **HookRelay**, a full-stack webhook relay and observability SaaS using **Node.js, Express, TypeScript, PostgreSQL, Prisma ORM 7, Redis, and BullMQ**, implementing the **Transactional Outbox** pattern and exponential backoff retries.
- Built multi-tenant **workspace RBAC** (`OWNER`, `ADMIN`, `DEVELOPER`, `VIEWER`), **Google OAuth 2.0 (PKCE + OIDC)** with HttpOnly cookie/CSRF protection, and **SSRF-hardened** webhook forwarding.
- Developed a responsive **React 19 + TypeScript** dashboard with **Socket.IO** live updates, **Recharts** analytics backed by PostgreSQL aggregations, CSV export, and a **Three.js / React Three Fiber** interactive 3D architecture visualization with WebGL/reduced-motion fallbacks.
- Implemented automated **Vitest + Supertest + React Testing Library** test suites covering auth, OAuth verification, RBAC, webhook delivery/replay, and UI theme persistence.

## 8. GitHub Repository Description
> Receive. Inspect. Deliver. Replay. Full-stack webhook management, inspection, forwarding, and replay SaaS built with React, TypeScript, Express, PostgreSQL (Prisma 7), Redis/BullMQ, Socket.IO, Three.js, and Google OAuth 2.0.
