export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'VIEWER';
export type AppRole = 'USER' | 'SUPPORT_ADMIN';
export type ProjectCategory =
  | 'ECOMMERCE'
  | 'PAYMENT'
  | 'AUTHENTICATION'
  | 'API_INTEGRATION'
  | 'SAAS'
  | 'AUTOMATION'
  | 'OTHER';
export type ProjectStatus = 'ACTIVE' | 'ARCHIVED';
export type EventStatus =
  | 'RECEIVED'
  | 'QUEUED'
  | 'PROCESSING'
  | 'DELIVERED'
  | 'RETRYING'
  | 'FAILED';
export type DeliveryStatus = 'PENDING' | 'SUCCESS' | 'FAILED';
export type NotificationType =
  | 'DELIVERY_FAILED'
  | 'DELIVERY_RECOVERED'
  | 'WORKSPACE_INVITATION'
  | 'PROJECT_CREATED'
  | 'SUPPORT_TICKET_REPLY'
  | 'SUPPORT_TICKET_STATUS';

export type TicketCategory =
  | 'ACCOUNT'
  | 'PROJECT'
  | 'WEBHOOK'
  | 'DELIVERY'
  | 'BILLING'
  | 'BUG_REPORT'
  | 'FEATURE_REQUEST'
  | 'OTHER';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface UserIdentity {
  id: string;
  provider: string;
  createdAt: string;
}

export interface UserPreferences {
  theme: 'LIGHT' | 'DARK' | 'SYSTEM';
  notificationPreferences: {
    deliveryFailed?: boolean;
    deliveryRecovered?: boolean;
    workspaceInvitation?: boolean;
    supportUpdates?: boolean;
  };
}

export interface User {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  contactNumber?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  bio?: string | null;
  profileImageUrl?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  onboardingCompleted: boolean;
  appRole: AppRole;
  hasPassword?: boolean;
  identities?: UserIdentity[];
  preferences?: UserPreferences | null;
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  role: WorkspaceRole;
  memberCount: number;
  projectCount: number;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  status: string;
  expiresAt: string;
  createdAt: string;
  workspace?: { id: string; name: string };
}

export interface Project {
  id: string;
  workspaceId: string;
  createdById?: string | null;
  name: string;
  description?: string | null;
  category: ProjectCategory;
  status: ProjectStatus;
  imageUrl?: string | null;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  workspace?: { id: string; name: string };
  createdBy?: { id: string; name: string; email: string } | null;
  isFavorite?: boolean;
  endpointCount?: number;
  eventCount?: number;
  lastActivityAt?: string | null;
  endpoints?: Endpoint[];
}

export interface Endpoint {
  id: string;
  projectId: string;
  name: string;
  uniqueToken: string;
  webhookUrl: string;
  destinationUrl: string;
  isActive: boolean;
  maxRetries: number;
  retryDelay: number;
  timeout: number;
  createdAt: string;
  updatedAt: string;
  project?: { id: string; name: string; workspaceId: string };
  _count?: { events: number };
}

export interface DeliveryAttempt {
  id: string;
  eventId: string;
  attemptNumber: number;
  status: DeliveryStatus;
  responseCode?: number | null;
  durationMs?: number | null;
  failureReason?: string | null;
  startedAt: string;
  completedAt?: string | null;
}

export interface WebhookEvent {
  id: string;
  endpointId: string;
  httpMethod: string;
  requestBody: unknown;
  queryParams: Record<string, unknown>;
  requestMetadata: Record<string, unknown>;
  status: EventStatus;
  receivedAt: string;
  updatedAt: string;
  endpoint?: {
    id: string;
    name: string;
    uniqueToken: string;
    destinationUrl: string;
    project?: { id: string; name: string; workspaceId: string };
  };
  deliveryAttempts?: DeliveryAttempt[];
  _count?: { deliveryAttempts: number };
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  linkUrl?: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AnalyticsData {
  summary: {
    totalEvents: number;
    deliveredCount: number;
    failedCount: number;
    pendingCount: number;
    retryCount?: number;
    recoveryCount?: number;
    successRate: number;
    avgDeliveryTimeMs: number;
  };
  eventsOverTime: Array<{
    date: string;
    total: number;
    delivered: number;
    failed: number;
    avgDurationMs?: number;
  }>;
  projectDistribution: Array<{
    projectId: string;
    name: string;
    events: number;
  }>;
  eventsByMethod?: Array<{
    method: string;
    count: number;
  }>;
  eventsByEndpoint?: Array<{
    endpointId: string;
    name: string;
    events: number;
  }>;
}

export interface SavedFilter {
  id: string;
  userId: string;
  workspaceId: string;
  name: string;
  filterConfig: Record<string, string>;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  workspaceId: string;
  userId?: string | null;
  projectId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  user?: { id: string; name: string; email: string; profileImageUrl?: string | null } | null;
  project?: { id: string; name: string } | null;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderId: string;
  message: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    appRole: AppRole;
  };
}

export interface SupportTicket {
  id: string;
  userId: string;
  assignedToId?: string | null;
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; name: string; email: string };
  assignedTo?: { id: string; name: string; email?: string } | null;
  messages?: SupportMessage[];
  _count?: { messages: number };
}
