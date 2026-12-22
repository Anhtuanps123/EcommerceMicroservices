import type { Metadata } from 'next';
import { Suspense } from 'react';
import { authed } from '@/lib/session';
import { api } from '@/lib/api';
import { AiChat } from '@/components/ai-chat';

export const metadata: Metadata = { title: 'Trợ lý Market — MarketHub' };

type AiMessage = { id: string; role: string; text: string; createdAt: string };

async function AiChatLoader() {
  const { token, items } = await authed('/chat/ai', async (token) => ({
    token,
    ...(await api<{ items: AiMessage[] }>('/chat/ai/messages', { token })),
  }));
  return <AiChat token={token} initialMessages={items} />;
}

export default function AiChatPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải trợ lý...</p>}>
      <AiChatLoader />
    </Suspense>
  );
}
