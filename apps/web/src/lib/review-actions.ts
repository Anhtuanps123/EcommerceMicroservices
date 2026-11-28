'use server';

import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { api, errorMessage } from './api';
import { authed } from './session';
import { uploadImages, validateImages } from './media';

export interface ReviewInput {
  orderItemId: string;
  rating: number;
  content: string;
  images: string[];
  anonymous: boolean;
}

export async function createReview(next: string, value: ReviewInput) {
  try {
    await authed(next, (token) => api('/reviews', { method: 'POST', token, body: JSON.stringify(value) }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}

export async function uploadReviewImages(next: string, formData: FormData) {
  const files = formData.getAll('files').filter((value): value is File => value instanceof File && value.size > 0);
  const validationError = validateImages(files, 5);
  if (validationError) return { error: validationError };
  try {
    const urls = await authed(next, (token) => uploadImages(token, files));
    return { urls };
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
}

export async function replyReview(id: string, reply: string) {
  try {
    await authed('/seller/reviews', (token) => api(`/reviews/${id}/reply`, { method: 'POST', token, body: JSON.stringify({ reply }) }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}
