import bcrypt from 'bcryptjs';
import { ThemePreference, WorkspaceRole } from '../generated/prisma/client.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';
import { deleteUploadedAssetByUrl, recordUploadedAsset } from './storageService.js';

const USER_PROFILE_SELECT = {
  id: true,
  name: true,
  username: true,
  email: true,
  contactNumber: true,
  city: true,
  state: true,
  country: true,
  bio: true,
  profileImageUrl: true,
  githubUrl: true,
  linkedinUrl: true,
  onboardingCompleted: true,
  appRole: true,
  passwordHash: true,
  createdAt: true,
  updatedAt: true,
  identities: {
    select: {
      id: true,
      provider: true,
      createdAt: true,
    },
  },
  preferences: {
    select: {
      theme: true,
      notificationPreferences: true,
    },
  },
} as const;

function formatUserProfile<T extends { passwordHash?: string | null }>(user: T) {
  const { passwordHash, ...rest } = user;
  return {
    ...rest,
    hasPassword: Boolean(passwordHash),
  };
}

export async function registerUser(input: {
  name: string;
  username?: string;
  email: string;
  password: string;
}) {
  const existingEmail = await prisma.user.findUnique({ where: { email: input.email } });
  if (existingEmail) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  if (input.username) {
    const existingUsername = await prisma.user.findUnique({
      where: { username: input.username },
    });
    if (existingUsername) {
      throw new AppError('This username is already taken', 409, 'USERNAME_EXISTS');
    }
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name,
        username: input.username ?? null,
        email: input.email,
        passwordHash,
      },
      select: USER_PROFILE_SELECT,
    });

    await tx.userPreference.create({
      data: {
        userId: user.id,
        theme: ThemePreference.SYSTEM,
      },
    });

    const workspace = await tx.workspace.create({
      data: {
        name: `${input.name.split(' ')[0]}'s Workspace`,
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: WorkspaceRole.OWNER,
          },
        },
      },
    });

    return { user, workspace };
  });

  const token = signToken({ userId: result.user.id, email: result.user.email });

  return {
    user: formatUserProfile(result.user),
    defaultWorkspace: result.workspace,
    token,
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: USER_PROFILE_SELECT,
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.passwordHash) {
    throw new AppError(
      'This account uses Google Sign-In. Please continue with Google or set a password in settings.',
      401,
      'PASSWORD_NOT_SET'
    );
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken({ userId: user.id, email: user.email });

  return {
    user: formatUserProfile(user),
    token,
  };
}

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_PROFILE_SELECT,
  });

  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  return formatUserProfile(user);
}

export async function updateUserProfile(
  userId: string,
  input: {
    name?: string;
    username?: string | null;
    email?: string;
    contactNumber?: string | null;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    bio?: string | null;
    githubUrl?: string | null;
    linkedinUrl?: string | null;
    currentPassword?: string;
    newPassword?: string;
  }
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  const data: Record<string, unknown> = {};

  if (input.name !== undefined) data.name = input.name;
  if (input.contactNumber !== undefined) data.contactNumber = input.contactNumber || null;
  if (input.city !== undefined) data.city = input.city || null;
  if (input.state !== undefined) data.state = input.state || null;
  if (input.country !== undefined) data.country = input.country || null;
  if (input.bio !== undefined) data.bio = input.bio || null;
  if (input.githubUrl !== undefined) data.githubUrl = input.githubUrl || null;
  if (input.linkedinUrl !== undefined) data.linkedinUrl = input.linkedinUrl || null;

  if (input.username !== undefined && input.username !== user.username) {
    if (input.username) {
      const takenUsername = await prisma.user.findUnique({
        where: { username: input.username },
      });
      if (takenUsername && takenUsername.id !== userId) {
        throw new AppError('This username is already taken', 409, 'USERNAME_EXISTS');
      }
      data.username = input.username;
    } else {
      data.username = null;
    }
  }

  if (input.email && input.email !== user.email) {
    const taken = await prisma.user.findUnique({ where: { email: input.email } });
    if (taken) {
      throw new AppError('Email is already in use', 409, 'EMAIL_EXISTS');
    }
    data.email = input.email;
  }

  if (input.newPassword) {
    if (user.passwordHash) {
      if (!input.currentPassword) {
        throw new AppError(
          'Current password is required to set a new password',
          400,
          'VALIDATION_ERROR'
        );
      }
      const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
      if (!matches) {
        throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
      }
    }
    data.passwordHash = await bcrypt.hash(input.newPassword, 10);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    select: USER_PROFILE_SELECT,
  });

  return formatUserProfile(updated);
}

export async function updateUserPassword(
  userId: string,
  input: { currentPassword?: string; newPassword: string }
) {
  return updateUserProfile(userId, {
    currentPassword: input.currentPassword,
    newPassword: input.newPassword,
  });
}

export async function updateUserAvatar(
  userId: string,
  file: { filename: string; mimetype: string; size: number }
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { profileImageUrl: true },
  });
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  if (user.profileImageUrl) {
    await deleteUploadedAssetByUrl(user.profileImageUrl);
  }

  const asset = await recordUploadedAsset({
    ownerId: userId,
    filename: file.filename,
    mimeType: file.mimetype,
    sizeBytes: file.size,
  });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { profileImageUrl: asset.publicUrl },
    select: USER_PROFILE_SELECT,
  });

  return formatUserProfile(updated);
}

export async function removeUserAvatar(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { profileImageUrl: true },
  });
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  if (user.profileImageUrl) {
    await deleteUploadedAssetByUrl(user.profileImageUrl);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { profileImageUrl: null },
    select: USER_PROFILE_SELECT,
  });

  return formatUserProfile(updated);
}

export async function getUserPreferences(userId: string) {
  const existing = await prisma.userPreference.findUnique({
    where: { userId },
  });
  if (existing) return existing;

  return prisma.userPreference.create({
    data: { userId, theme: ThemePreference.SYSTEM },
  });
}

export async function updateUserPreferences(
  userId: string,
  input: {
    theme?: 'LIGHT' | 'DARK' | 'SYSTEM';
    notificationPreferences?: Record<string, boolean>;
  }
) {
  const current = await getUserPreferences(userId);
  const currentNotif =
    (current.notificationPreferences as Record<string, boolean>) || {};

  return prisma.userPreference.upsert({
    where: { userId },
    create: {
      userId,
      theme: (input.theme as ThemePreference) ?? ThemePreference.SYSTEM,
      notificationPreferences: {
        ...currentNotif,
        ...(input.notificationPreferences ?? {}),
      },
    },
    update: {
      ...(input.theme ? { theme: input.theme as ThemePreference } : {}),
      ...(input.notificationPreferences
        ? {
            notificationPreferences: {
              ...currentNotif,
              ...input.notificationPreferences,
            },
          }
        : {}),
    },
  });
}

export async function completeOnboarding(userId: string) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { onboardingCompleted: true },
    select: USER_PROFILE_SELECT,
  });
  return formatUserProfile(updated);
}

export async function deleteUserAccount(userId: string, password?: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      ownedWorkspaces: {
        include: {
          _count: { select: { members: true } },
        },
      },
      uploadedAssets: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  if (user.passwordHash) {
    if (!password) {
      throw new AppError('Password is required to delete your account', 400, 'VALIDATION_ERROR');
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Incorrect password', 401, 'INVALID_PASSWORD');
    }
  }

  const sharedOwned = user.ownedWorkspaces.filter((w) => w._count.members > 1);
  if (sharedOwned.length > 0) {
    throw new AppError(
      `You own shared workspace(s) (${sharedOwned.map((w) => w.name).join(', ')}). Transfer ownership or remove other members before deleting your account.`,
      409,
      'OWNED_SHARED_WORKSPACES'
    );
  }

  for (const asset of user.uploadedAssets) {
    await deleteUploadedAssetByUrl(asset.publicUrl);
  }

  await prisma.$transaction(async (tx) => {
    for (const ws of user.ownedWorkspaces) {
      await tx.workspace.delete({ where: { id: ws.id } });
    }
    await tx.user.delete({ where: { id: userId } });
  });
}
