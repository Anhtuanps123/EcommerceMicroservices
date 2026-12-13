'use client';

// Chat nổi ở chi tiết sản phẩm (10.9d, Figma 75:19122): nút "Chat với shop" + nút nổi "Chat (N)" mở khung chat ngay trên trang
// Desktop: khung góc phải dưới; mobile: toàn màn hình. Mở lần đầu → tạo / mở hội thoại gắn sản phẩm đang xem
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Maximize2, MessageCircle, Store, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { ChatMessage, ChatUnread, Conversation } from '@/lib/types';
import { ChatBody, useConversation, type ChatProduct } from './chat-app';
import { buttonClass } from './ui';

type Opened = { conversation: Conversation; messages: { items: ChatMessage[]; hasMore: boolean } };

export function ChatWidget({
  token,
  userId,
  sellerId,
  shopName,
  product,
  className,
}: {
  token: string;
  userId: string;
  sellerId: string;
  shopName: string;
  product: ChatProduct;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [error, setError] = useState<string>();
  const [unread, setUnread] = useState(0);

  const loadUnread = () => void api<ChatUnread>('/chat/unread', { token }).then((u) => setUnread(u.buyer)).catch(() => {});
  useEffect(loadUnread, [token]);
  // Header (realtime.tsx) lấy lại số chưa đọc khi có event chat → cập nhật nút nổi
  useEffect(() => {
    const onUnread = (event: Event) => setUnread((event as CustomEvent<ChatUnread>).detail.buyer);
    window.addEventListener('chat:unread', onUnread);
    return () => window.removeEventListener('chat:unread', onUnread);
  }, []);

  const show = async () => {
    setOpen(true);
    setError(undefined);
    try {
      const conversation = await api<Conversation>('/chat/conversations', {
        method: 'POST',
        token,
        body: JSON.stringify({ sellerId, productId: product.id }),
      });
      const messages = await api<Opened['messages']>(`/chat/conversations/${conversation.id}/messages`, { token });
      setOpened({ conversation, messages });
    } catch {
      setError('Không mở được hội thoại, thử lại sau.');
    }
  };

  const close = () => {
    setOpen(false);
    setOpened(null);
    loadUnread();
  };

  return (
    <>
      <button type="button" onClick={show} className={buttonClass('secondary', className)}>
        <MessageCircle className="size-4" />
        Chat với shop
      </button>

      {!open && (
        <button
          type="button"
          onClick={show}
          className="fixed right-6 bottom-6 z-40 hidden items-center gap-2 rounded-full bg-brand px-5 py-3 font-semibold text-on-brand shadow-popover hover:bg-brand-hover md:flex"
        >
          <MessageCircle className="size-5" />
          Chat{unread > 0 && ` (${unread > 99 ? '99+' : unread})`}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={`Chat với ${shopName}`}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-surface md:inset-auto md:right-6 md:bottom-6 md:h-130 md:max-h-[calc(100dvh-96px)] md:w-90 md:rounded-md md:shadow-popover"
        >
          <header className="flex items-center gap-3 bg-brand px-3 py-2.5 text-on-brand">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
              <Store className="size-5" />
            </span>
            <p className="min-w-0 flex-1 truncate font-semibold">{shopName}</p>
            {opened && (
              <Link href={`/chat?c=${opened.conversation.id}`} className="p-1 hover:opacity-80" aria-label="Mở trang Tin nhắn" title="Mở trang Tin nhắn">
                <Maximize2 className="size-4" />
              </Link>
            )}
            <button type="button" onClick={close} className="p-1 hover:opacity-80" aria-label="Đóng">
              <X className="size-5" />
            </button>
          </header>
          {opened ? (
            <WidgetChat key={opened.conversation.id} token={token} userId={userId} opened={opened} product={product} />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-page p-4 text-center text-fg-secondary">
              {error ? (
                <>
                  <p className="text-error">{error}</p>
                  <button type="button" onClick={show} className="font-medium text-brand hover:underline">
                    Thử lại
                  </button>
                </>
              ) : (
                <p>Đang mở hội thoại…</p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function WidgetChat({ token, userId, opened, product }: { token: string; userId: string; opened: Opened; product: ChatProduct }) {
  const chat = useConversation({ token, userId, role: 'buyer', conversation: opened.conversation, messages: opened.messages });
  return <ChatBody chat={chat} userId={userId} product={product} compact />;
}
