import { InvitationStatus, NotificationType, WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { assertWorkspaceAccess } from '../middleware/workspaceMiddleware.js';

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          _count: {
            select: { members: true, projects: true },
          },
        },
      },
    },
    orderBy: { joinedAt: 'asc' },
  });

  return memberships.map((m) => ({
    ...m.workspace,
    role: m.role,
    memberCount: m.workspace._count.members,
    projectCount: m.workspace._count.projects,
  }));
}

export async function createWorkspace(userId: string, name: string) {
  return prisma.workspace.create({
    data: {
      name,
      ownerId: userId,
      members: {
        create: {
          userId,
          role: WorkspaceRole.OWNER,
        },
      },
    },
    include: {
      _count: { select: { members: true, projects: true } },
    },
  });
}

export async function getWorkspaceDetails(userId: string, workspaceId: string) {
  const membership = await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.VIEWER);

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      _count: { select: { members: true, projects: true } },
    },
  });

  if (!workspace) {
    throw new AppError('Workspace not found', 404, 'NOT_FOUND');
  }

  return { ...workspace, role: membership.role };
}

export async function updateWorkspace(userId: string, workspaceId: string, name: string) {
  await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.ADMIN);

  return prisma.workspace.update({
    where: { id: workspaceId },
    data: { name },
  });
}

export async function deleteWorkspace(userId: string, workspaceId: string) {
  await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.OWNER);
  await prisma.workspace.delete({ where: { id: workspaceId } });
}

export async function listWorkspaceMembers(userId: string, workspaceId: string) {
  await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.VIEWER);

  const [members, invitations] = await Promise.all([
    prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { joinedAt: 'asc' },
    }),
    prisma.workspaceInvitation.findMany({
      where: { workspaceId, status: InvitationStatus.PENDING },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return { members, invitations };
}

export async function listWorkspaceInvitations(userId: string, workspaceId: string) {
  await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.VIEWER);
  return prisma.workspaceInvitation.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function revokeWorkspaceInvitation(
  userId: string,
  workspaceId: string,
  invitationId: string
) {
  await assertWorkspaceAccess(userId, workspaceId, WorkspaceRole.ADMIN);
  const inv = await prisma.workspaceInvitation.findFirst({
    where: { id: invitationId, workspaceId },
  });
  if (!inv) {
    throw new AppError('Invitation not found', 404, 'NOT_FOUND');
  }
  return prisma.workspaceInvitation.update({
    where: { id: invitationId },
    data: { status: InvitationStatus.REVOKED },
  });
}

export async function inviteWorkspaceMember(
  actorUserId: string,
  workspaceId: string,
  email: string,
  role: WorkspaceRole
) {
  await assertWorkspaceAccess(actorUserId, workspaceId, WorkspaceRole.ADMIN);

  if (role === WorkspaceRole.OWNER) {
    throw new AppError('Cannot invite a member as OWNER', 400, 'INVALID_ROLE');
  }

  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  if (!workspace) {
    throw new AppError('Workspace not found', 404, 'NOT_FOUND');
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    const existingMember = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: existingUser.id } },
    });
    if (existingMember) {
      throw new AppError('User is already a member of this workspace', 409, 'ALREADY_MEMBER');
    }
  }

  const existingInvite = await prisma.workspaceInvitation.findFirst({
    where: { workspaceId, email, status: InvitationStatus.PENDING },
  });
  if (existingInvite) {
    throw new AppError('A pending invitation already exists for this email', 409, 'INVITE_EXISTS');
  }

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    const inv = await tx.workspaceInvitation.create({
      data: {
        workspaceId,
        email,
        role,
        status: InvitationStatus.PENDING,
        expiresAt,
      },
    });

    if (existingUser) {
      await tx.notification.create({
        data: {
          userId: existingUser.id,
          type: NotificationType.WORKSPACE_INVITATION,
          message: `You have been invited to join workspace "${workspace.name}" as ${role}.`,
        },
      });
    }

    return inv;
  });
}

export async function updateWorkspaceMemberRole(
  actorUserId: string,
  workspaceId: string,
  memberId: string,
  role: WorkspaceRole
) {
  const actorMembership = await assertWorkspaceAccess(actorUserId, workspaceId, WorkspaceRole.ADMIN);

  const target = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
  });

  if (!target) {
    throw new AppError('Workspace member not found', 404, 'NOT_FOUND');
  }

  if (target.role === WorkspaceRole.OWNER) {
    throw new AppError('Cannot change the role of the workspace owner', 403, 'FORBIDDEN');
  }

  if (role === WorkspaceRole.OWNER && actorMembership.role !== WorkspaceRole.OWNER) {
    throw new AppError('Only the workspace owner can transfer ownership', 403, 'FORBIDDEN');
  }

  return prisma.workspaceMember.update({
    where: { id: memberId },
    data: { role },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function removeWorkspaceMember(
  actorUserId: string,
  workspaceId: string,
  memberId: string
) {
  await assertWorkspaceAccess(actorUserId, workspaceId, WorkspaceRole.ADMIN);

  const target = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
  });

  if (!target) {
    throw new AppError('Workspace member not found', 404, 'NOT_FOUND');
  }

  if (target.role === WorkspaceRole.OWNER) {
    throw new AppError('Cannot remove the workspace owner', 403, 'FORBIDDEN');
  }

  await prisma.workspaceMember.delete({ where: { id: memberId } });
}

export async function listMyInvitations(email: string) {
  return prisma.workspaceInvitation.findMany({
    where: {
      email,
      status: InvitationStatus.PENDING,
      expiresAt: { gt: new Date() },
    },
    include: {
      workspace: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function respondToInvitation(
  userId: string,
  userEmail: string,
  invitationId: string,
  accept: boolean
) {
  const invitation = await prisma.workspaceInvitation.findUnique({
    where: { id: invitationId },
  });

  if (!invitation || invitation.email !== userEmail) {
    throw new AppError('Invitation not found', 404, 'NOT_FOUND');
  }

  if (invitation.status !== InvitationStatus.PENDING) {
    throw new AppError('Invitation has already been processed', 400, 'INVALID_STATE');
  }

  if (invitation.expiresAt < new Date()) {
    await prisma.workspaceInvitation.update({
      where: { id: invitationId },
      data: { status: InvitationStatus.EXPIRED },
    });
    throw new AppError('Invitation has expired', 400, 'INVITE_EXPIRED');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.workspaceInvitation.update({
      where: { id: invitationId },
      data: {
        status: accept ? InvitationStatus.ACCEPTED : InvitationStatus.REVOKED,
      },
    });

    if (accept) {
      await tx.workspaceMember.upsert({
        where: {
          workspaceId_userId: {
            workspaceId: invitation.workspaceId,
            userId,
          },
        },
        update: { role: invitation.role },
        create: {
          workspaceId: invitation.workspaceId,
          userId,
          role: invitation.role,
        },
      });
    }

    return updated;
  });
}
