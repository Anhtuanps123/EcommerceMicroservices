import { api } from './api';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maxSize = 5 * 1024 * 1024;

export function validateImages(files: File[], limit: number) {
  if (files.length > limit) return `Tối đa ${limit} ảnh.`;
  if (files.some((file) => !allowedTypes.has(file.type))) return 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.';
  if (files.some((file) => file.size > maxSize)) return 'Mỗi ảnh không được vượt quá 5MB.';
}

export async function uploadImages(token: string, files: File[]) {
  if (!files.length) return [];
  const body = new FormData();
  files.forEach((file) => body.append('files', file));
  const result = await api<{ urls: string[] }>('/media/images', { method: 'POST', token, body });
  return result.urls;
}
