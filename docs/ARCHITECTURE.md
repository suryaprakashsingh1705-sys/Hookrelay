# HookRelay — System Architecture

```mermaid
flowchart LR
    Provider["External Provider (Stripe/GitHub)"] -->|"POST /hooks/:token"| API["Express API Server"]
    API -->|"1. Tx: WebhookEvent + OutboxJob"| PG[("PostgreSQL (JSONB)")]
    API -->|"2. Enqueue DeliveryJob"| Redis[("Redis + BullMQ")]
    API -->|"3. 202 Accepted"| Provider
    Worker["Background Delivery Worker"] -->|"4. Consume Job"| Redis
    Worker -->|"5. HTTP Forward"| Dest["Developer Destination App"]
    Worker -->|"6. Store DeliveryAttempt & Status"| PG
    Worker -->|"7. Publish Realtime Event"| Redis
    Redis -->|"8. Pub/Sub"| API
    API -->|"9. Socket.IO Push"| Client["React Dashboard"]
```

## Key Architectural Patterns

1. **Transactional Outbox**: Incoming webhooks are written to `webhook_events` and `outbox_jobs` in a single PostgreSQL transaction. If Redis is temporarily unreachable, the worker's outbox poller (`flushPendingOutboxJobs`) automatically recovers and publishes pending jobs.
2. **Decoupled Worker Process**: `server/src/workers/deliveryWorker.ts` runs independently from the HTTP API, processing deliveries concurrently and scheduling exponential backoff retries via BullMQ delayed jobs.
3. **Real-Time Bridge**: The worker publishes status changes to Redis Pub/Sub (`hookrelay:realtime`), which the API server forwards to authenticated Socket.IO rooms (`workspace:<id>` and `user:<id>`).
