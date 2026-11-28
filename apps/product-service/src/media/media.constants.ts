import { resolve } from 'node:path';

export const uploadDirectory = () =>
  resolve(process.env.UPLOAD_DIR ?? 'uploads');
export const allowedImageTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const maxImageSize = 5 * 1024 * 1024;
export const maxImageCount = 9;
