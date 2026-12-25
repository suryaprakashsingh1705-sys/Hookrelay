import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { env } from './env.js';
import { AppError } from '../utils/AppError.js';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function ensureUploadDirectory(): string {
  if (!fs.existsSync(env.uploadDirectory)) {
    fs.mkdirSync(env.uploadDirectory, { recursive: true });
  }
  return env.uploadDirectory;
}

const extensionByMime: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, ensureUploadDirectory());
  },
  filename: (_req, file, cb) => {
    const ext = extensionByMime[file.mimetype] || '.bin';
    cb(null, `${uuidv4()}${ext}`);
  },
});

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          'Unsupported image format. Allowed: PNG, JPEG, WEBP, SVG.',
          400,
          'INVALID_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});
