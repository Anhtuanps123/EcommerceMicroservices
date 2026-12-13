import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ChatInbox } from '@/components/chat-inbox';

export const metadata: Metadata = { title: 'Tin nhắn — Kênh người bán' };

export default function SellerChatPage({ searchParams }: PageProps<'/seller/chat'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải tin nhắn...</p>}>
      <ChatInbox role="seller" basePath="/seller/chat" searchParams={searchParams} />
    </Suspense>
  );
}
