import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  WorkspaceRole,
  EventStatus,
  DeliveryStatus,
  NotificationType,
} from '../src/generated/prisma/client.js';
import bcrypt from 'bcryptjs';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding HookRelay database (Prisma 7)...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const owner = await prisma.user.upsert({
    where: { email: 'alex@hookrelay.dev' },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: 'alex@hookrelay.dev',
      passwordHash,
    },
  });

  const devUser = await prisma.user.upsert({
    where: { email: 'sam@hookrelay.dev' },
    update: {},
    create: {
      name: 'Sam Chen',
      email: 'sam@hookrelay.dev',
      passwordHash,
    },
  });

  let workspace = await prisma.workspace.findFirst({
    where: { ownerId: owner.id, name: 'Acme Payments Team' },
  });

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: {
        name: 'Acme Payments Team',
        ownerId: owner.id,
        members: {
          create: [
            { userId: owner.id, role: WorkspaceRole.OWNER },
            { userId: devUser.id, role: WorkspaceRole.DEVELOPER },
          ],
        },
      },
    });
  }

  let project = await prisma.project.findFirst({
    where: { workspaceId: workspace.id, name: 'Stripe Billing Sync' },
  });

  if (!project) {
    project = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        name: 'Stripe Billing Sync',
        description: 'Receives payment.success, invoice.paid, and refund webhooks from Stripe.',
      },
    });
  }

  const endpoint = await prisma.endpoint.upsert({
    where: { uniqueToken: 'wh_demo_stripe_01' },
    update: {},
    create: {
      projectId: project.id,
      name: 'Stripe Production Webhook',
      uniqueToken: 'wh_demo_stripe_01',
      destinationUrl: 'http://localhost:5050/webhook',
      isActive: true,
      maxRetries: 3,
      retryDelay: 5000,
      timeout: 10000,
    },
  });

  const existingEvents = await prisma.webhookEvent.count({
    where: { endpointId: endpoint.id },
  });

  if (existingEvents === 0) {
    const now = Date.now();
    const event1 = await prisma.webhookEvent.create({
      data: {
        endpointId: endpoint.id,
        httpMethod: 'POST',
        requestBody: {
          id: 'evt_1Q9x2L',
          type: 'payment.success',
          data: {
            customerId: 'cus_9912',
            amount: 4900,
            currency: 'USD',
          },
        },
        queryParams: { source: 'stripe', api_version: '2025-02' },
        requestMetadata: {
          ip: '54.187.205.235',
          contentType: 'application/json',
          userAgent: 'Stripe/1.0 (+https://stripe.com/docs/webhooks)',
        },
        status: EventStatus.DELIVERED,
        receivedAt: new Date(now - 3600_000),
      },
    });

    await prisma.deliveryAttempt.create({
      data: {
        eventId: event1.id,
        attemptNumber: 1,
        status: DeliveryStatus.SUCCESS,
        responseCode: 200,
        durationMs: 42,
        startedAt: new Date(now - 3600_000),
        completedAt: new Date(now - 3600_000 + 42),
      },
    });

    const event2 = await prisma.webhookEvent.create({
      data: {
        endpointId: endpoint.id,
        httpMethod: 'POST',
        requestBody: {
          id: 'evt_1Q9x8P',
          type: 'invoice.payment_failed',
          data: {
            invoiceId: 'in_8821',
            attemptCount: 2,
          },
        },
        queryParams: {},
        requestMetadata: {
          ip: '54.187.205.235',
          contentType: 'application/json',
          userAgent: 'Stripe/1.0',
        },
        status: EventStatus.FAILED,
        receivedAt: new Date(now - 1800_000),
      },
    });

    await prisma.deliveryAttempt.createMany({
      data: [
        {
          eventId: event2.id,
          attemptNumber: 1,
          status: DeliveryStatus.FAILED,
          responseCode: 503,
          failureReason: 'Destination returned HTTP 503 Service Unavailable',
          durationMs: 185,
          startedAt: new Date(now - 1800_000),
          completedAt: new Date(now - 1800_000 + 185),
        },
        {
          eventId: event2.id,
          attemptNumber: 2,
          status: DeliveryStatus.FAILED,
          responseCode: 503,
          failureReason: 'Destination returned HTTP 503 Service Unavailable',
          durationMs: 210,
          startedAt: new Date(now - 1795_000),
          completedAt: new Date(now - 1795_000 + 210),
        },
      ],
    });

    await prisma.notification.create({
      data: {
        userId: owner.id,
        type: NotificationType.DELIVERY_FAILED,
        message: 'Event evt_1Q9x8P failed delivery to Stripe Production Webhook after retries.',
        isRead: false,
      },
    });
  }

  console.log('Seed completed. Demo user: alex@hookrelay.dev / Password123!');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
