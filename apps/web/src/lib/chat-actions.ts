'use server';

import { redirect } from 'next/navigation';
import { api, ApiError } from './api';
import { authed } from './session';
import type { Conversation } from './types';

// "Chat với shop": mở / tạo hội thoại (gắn sản phẩm đang xem) → /chat?c=; chưa đăng nhập → login rồi quay lại `next`
export async function openChat(sellerId: string, productId: string | undefined, next: string) {
  const conversation = await authed(next, (token) =>
    api<Conversation>('/chat/conversations', { method: 'POST', token, body: JSON.stringify({ sellerId, productId }) }).catch((error) => {
      if (error instanceof ApiError && error.status === 400) return null; // shop của chính mình
      throw error;
    }),
  );
  redirect(conversation ? `/chat?c=${conversation.id}` : '/seller/chat');
}
