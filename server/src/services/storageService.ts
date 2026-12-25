import fs from 'fs/promises';
import path from 'path';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

export async function recordUploadedAsset(input: {
  ownerId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}) {
  const publicUrl = `${env.publicBaseUrl}/uploads/${input.filename}`;
  return prisma.uploadedAsset.create({
    data: {
      ownerId: input.ownerId,
      storageKey: input.filename,
      publicUrl,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
    },
  });
}

export async function deleteUploadedAssetByUrl(publicUrl: string | null | undefined) {
  if (!publicUrl) return;
  const match = publicUrl.match(/\/uploads\/([a-zA-Z0-9._-]+)$/);
  if (!match) return;
  const storageKey = match[1];

  await prisma.uploadedAsset.deleteMany({ where: { storageKey } }).catch(() => {});

  const filePath = path.join(env.uploadDirectory, storageKey);
  await fs.unlink(filePath).catch(() => {});
}
