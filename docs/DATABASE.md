# HookRelay Database Architecture (PostgreSQL + Prisma ORM 7)

HookRelay uses PostgreSQL with **Prisma ORM 7** (`@prisma/client@7` + `@prisma/adapter-pg@7`) and incremental version-controlled migrations in `server/prisma/migrations/`.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ AccountIdentity : has
    User ||--o| UserPreference : has
    User ||--o{ Workspace : owns
    User ||--o{ WorkspaceMember : joins
    Workspace ||--o{ WorkspaceMember : contains
    Workspace ||--o{ Project : contains
    Workspace ||--o{ WorkspaceInvitation : issues
    Project ||--o{ Endpoint : defines
    Project ||--o{ ProjectFavorite : starred_by
    Project ||--o{ RecentProject : viewed_by
    Endpoint ||--o{ WebhookEvent : receives
    WebhookEvent ||--o{ DeliveryAttempt : tracks
    WebhookEvent ||--o{ OutboxJob : schedules
    User ||--o{ Notification : receives
    User ||--o{ SupportTicket : submits
    SupportTicket ||--o{ SupportMessage : contains
    User ||--o{ UploadedAsset : owns
```

## Core & SaaS Models
- **User & AccountIdentity:** Nullable `passwordHash` for Google-only accounts, unique `email` and `username`, `appRole` (`USER` | `SUPPORT_ADMIN`), profile metadata, and `AccountIdentity` unique on `(provider, providerAccountId)`.
- **UserPreference:** Persists `theme` (`LIGHT` | `DARK` | `SYSTEM`) and notification preferences.
- **Workspace, WorkspaceMember, WorkspaceInvitation:** Multi-tenant isolation with `OWNER`, `ADMIN`, `DEVELOPER`, `VIEWER` roles.
- **Project, ProjectFavorite, RecentProject:** Categorized projects with `ACTIVE`/`ARCHIVED` status, image URLs, favorites, and recent views.
- **Endpoint, WebhookEvent, DeliveryAttempt, OutboxJob:** Transactional outbox + JSONB payloads + per-attempt latency and response tracking.
- **SupportTicket, SupportMessage, ContactSubmission, ActivityLog, SavedFilter, UploadedAsset:** Support system, audit activity timeline, saved event filters, and uploaded asset tracking.
