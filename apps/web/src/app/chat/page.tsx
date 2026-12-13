import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ChatInbox } from '@/components/chat-inbox';

export const metadata: Metadata = { title: 'Tin nhắn — MarketHub' };

export default function ChatPage({ searchParams }: PageProps<'/chat'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải tin nhắn...</p>}>
      <ChatInbox role="buyer" basePath="/chat" searchParams={searchParams} />
    </Suspense>
  );
}
