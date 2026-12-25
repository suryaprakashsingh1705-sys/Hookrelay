# HookRelay — REST API Reference

All authenticated routes require `Authorization: Bearer <token>`.

## Health & Webhook Receiver
- `GET /api/health` — Service health check.
- `ALL /hooks/:token` — Public webhook ingestion endpoint. Persists `WebhookEvent` + `OutboxJob` and returns `202 Accepted`.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user + default personal workspace.
- `POST /api/auth/login` — Authenticate and receive JWT.
- `POST /api/auth/logout` — Logout acknowledgement.
- `GET /api/auth/me` — Get current authenticated user.

## Users (`/api/users`)
- `GET /api/users/profile` — Get user profile.
- `PUT /api/users/profile` — Update name, email, or password.

## Workspaces (`/api/workspaces`)
- `GET /api/workspaces` — List user's workspaces.
- `POST /api/workspaces` — Create a workspace.
- `GET /api/workspaces/:id` — Get workspace details.
- `PUT /api/workspaces/:id` — Rename workspace (`ADMIN+`).
- `DELETE /api/workspaces/:id` — Delete workspace (`OWNER`).
- `GET /api/workspaces/:id/members` — List members & pending invitations.
- `POST /api/workspaces/:id/members` — Invite member by email (`ADMIN+`).
- `PUT /api/workspaces/:id/members/:memberId` — Update member role (`ADMIN+`).
- `DELETE /api/workspaces/:id/members/:memberId` — Remove member (`ADMIN+`).
- `GET /api/workspaces/invitations/pending` — List current user's pending invitations.
- `POST /api/workspaces/invitations/:invitationId/respond` — Accept or decline invitation.

## Projects (`/api/projects`)
- `GET /api/projects?workspaceId=...` — List projects.
- `POST /api/projects` — Create project (`DEVELOPER+`).
- `GET /api/projects/:id` — Get project details & endpoints.
- `PUT /api/projects/:id` — Update project (`DEVELOPER+`).
- `DELETE /api/projects/:id` — Delete project (`ADMIN+`).

## Endpoints (`/api/endpoints`)
- `GET /api/endpoints?projectId=...&workspaceId=...` — List endpoints.
- `POST /api/endpoints` — Create endpoint & generate `uniqueToken` (`DEVELOPER+`).
- `GET /api/endpoints/:id` — Get endpoint details.
- `PUT /api/endpoints/:id` — Update endpoint configuration (`DEVELOPER+`).
- `DELETE /api/endpoints/:id` — Delete endpoint (`ADMIN+`).

## Events (`/api/events`)
- `GET /api/events` — Filter, search, sort, and paginate events (`workspaceId`, `projectId`, `endpointId`, `status`, `httpMethod`, `search`, `startDate`, `endDate`, `sortBy`, `sortOrder`, `page`, `limit`).
- `GET /api/events/:id` — Get event details with delivery attempts.
- `GET /api/events/:id/attempts` — List delivery attempts for an event.
- `POST /api/events/:id/replay` — Queue a manual replay (`DEVELOPER+`).

## Analytics & Notifications
- `GET /api/analytics?workspaceId=...&projectId=...&startDate=...&endDate=...` — Get summary metrics, daily time series, and project distribution.
- `GET /api/notifications` — List notifications and unread count.
- `PATCH /api/notifications/:id/read` — Mark notification as read.
- `PATCH /api/notifications/read-all` — Mark all notifications as read.
