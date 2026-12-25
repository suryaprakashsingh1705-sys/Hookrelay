# HookRelay — Features

1. **Authentication & Profile**: JWT-based registration, login, logout, profile updates, and password changes.
2. **Team Workspaces & RBAC**: Multi-workspace support, email invitations, role assignment (`OWNER`, `ADMIN`, `DEVELOPER`, `VIEWER`), and backend permission enforcement.
3. **Project Management**: Group endpoints by application/service, view project-specific events, and manage settings.
4. **Unique Webhook Endpoints**: Generate `wh_*` tokens, copy receiver URLs, toggle active/disabled status, configure destination URL, max retries, base retry delay, and timeout.
5. **Webhook Receiver**: Accepts `POST`, `PUT`, `PATCH`, `GET`, `DELETE` at `/hooks/:token`, stores `requestBody`, `queryParams`, and `requestMetadata` as PostgreSQL `JSONB`.
6. **Webhook Inspector**: Formatted JSON viewer with one-click copy, metadata inspection, and response status/latency tracking.
7. **Event Forwarding & Delivery History**: Tracks every `DeliveryAttempt` with attempt number, status, HTTP response code, duration (ms), and error details.
8. **Automatic Exponential Backoff**: BullMQ delayed jobs retry failed deliveries (`retryDelay * 2^(attempt-1)`) up to `maxRetries`.
9. **Manual Replay**: One-click replay queues a new delivery attempt while preserving the original event and prior attempt history.
10. **Real-Time Dashboard**: Socket.IO streams `event:received`, `event:updated`, and `notification:new` events live without page refresh.
11. **Search, Filtering & Pagination**: Backend-powered filtering by project, endpoint, status, HTTP method, date range, and search query.
12. **Analytics**: PostgreSQL-aggregated delivery success rate, average latency, daily event trends, and project distribution charts.
13. **In-App Notifications**: Alerts for final delivery failures, recovery after retries, and workspace invitations.
14. **Responsive Dark/Light UI**: Developer-focused interface with sidebar navigation, skeletons, empty states, and toast notifications.
