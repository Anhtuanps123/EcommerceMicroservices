'use client';

// Chat (10.9, Figma Chat / Gửi lỗi · Mất kết nối): danh sách hội thoại + khung chat, gửi qua Gateway bằng token, nhận realtime qua Socket.IO
// Dùng chung buyer (/chat) và seller (/seller/chat): `role` quyết định phía của mình trong hội thoại
import Link from 'next/link';
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { io } from 'socket.io-client';
import { ArrowLeft, ImageIcon, MessageCircle, Search, SendHorizontal, Store, User as UserIcon, WifiOff } from 'lucide-react';
import { CHAT_MESSAGE, CHAT_READ } from '@ecommerce/shared';
import { api, API_URL } from '@/lib/api';
import { buyerName, formatPrice, shopName } from '@/lib/format';
import type { ChatMessage, Conversation, Product } from '@/lib/types';
import { cx, EmptyState } from './ui';

type Role = 'buyer' | 'seller';
type Draft = { text?: string; imageUrl?: string; file?: File };
type Item = ChatMessage & { status?: 'sending' | 'failed'; draft?: Draft };
type MessageEvent = { message: ChatMessage; conversation: Conversation };
type ReadEvent = { conversationId: string; readerId: string; readAt: string };
export type ChatProduct = Pick<Product, 'id' | 'name' | 'price' | 'imageUrl'>;

const MAX_IMAGE = 5 * 1024 * 1024;
const path = (conversationId: string) => `/chat/conversations/${conversationId}`;

const partnerName = (c: Conversation, role: Role) =>
  role === 'buyer' ? shopName({ fullName: c.sellerName }, c.sellerId) : buyerName({ fullName: c.buyerName }, c.buyerId);
const myUnread = (c: Conversation, role: Role) => (role === 'buyer' ? c.buyerUnread : c.sellerUnread);
const isMine = (c: Conversation, role: Role, userId: string) => (role === 'buyer' ? c.buyerId : c.sellerId) === userId;

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const time = (date: string) => new Date(date).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const dayLabel = (date: string) => {
  const value = new Date(date);
  return sameDay(value, new Date()) ? 'Hôm nay' : value.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
// Giờ ở danh sách: hôm nay → 14:32, hôm qua → "Hôm qua", cũ hơn → 20/11
const listTime = (date: string) => {
  const value = new Date(date);
  const yesterday = new Date(Date.now() - 86_400_000);
  if (sameDay(value, new Date())) return time(date);
  if (sameDay(value, yesterday)) return 'Hôm qua';
  return value.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
};

// Logic 1 hội thoại (dùng ở /chat, /seller/chat và widget nổi): tin nhắn, đã đọc, socket realtime, gửi / thử lại, tải tin cũ
// onConversation: nhận mọi hội thoại cập nhật qua socket (danh sách bên trái)
export function useConversation({
  token,
  userId,
  role,
  conversation,
  messages,
  onConversation,
}: {
  token: string;
  userId: string;
  role: Role;
  conversation: Conversation | null;
  messages: { items: ChatMessage[]; hasMore: boolean } | null;
  onConversation?: (conversation: Conversation) => void;
}) {
  const [active, setActive] = useState(conversation);
  const [items, setItems] = useState<Item[]>(messages?.items ?? []);
  const [hasMore, setHasMore] = useState(messages?.hasMore ?? false);
  const [online, setOnline] = useState(true);
  const [error, setError] = useState<string>();
  const activeId = conversation?.id;
  const onConversationRef = useRef(onConversation);
  onConversationRef.current = onConversation;

  const upsertConversation = useCallback(
    (c: Conversation) => {
      if (!isMine(c, role, userId)) return;
      onConversationRef.current?.(c);
      if (c.id === activeId) setActive(c);
    },
    [role, userId, activeId],
  );

  // Tin từ server thay tin tạm cùng clientId (HTTP trả về và socket có thể tới trước / sau nhau)
  const mergeMessage = useCallback((message: ChatMessage) => {
    setItems((current) => {
      const index = current.findIndex((m) => m.id === message.id || (message.clientId && m.clientId === message.clientId));
      if (index < 0) return [...current, message];
      return current.map((m, i) => (i === index ? message : m));
    });
  }, []);

  const markRead = useCallback(async () => {
    if (!activeId) return;
    const c = await api<Conversation>(`${path(activeId)}/read`, { method: 'POST', token }).catch(() => null);
    if (c) upsertConversation(c);
  }, [activeId, token, upsertConversation]);

  // Mất kết nối → tải lại tin mới nhất khi kết nối lại (event lúc offline bị mất)
  const reload = useCallback(async () => {
    if (!activeId) return;
    const page = await api<{ items: ChatMessage[] }>(`${path(activeId)}/messages`, { token }).catch(() => null);
    page?.items.forEach(mergeMessage);
    void markRead();
  }, [activeId, token, mergeMessage, markRead]);

  useEffect(() => {
    if (conversation && myUnread(conversation, role) > 0) void markRead();
  }, []);

  useEffect(() => {
    const socket = io(API_URL, { auth: { token } });
    let wasOffline = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    socket.on('connect', () => {
      setOnline(true);
      if (wasOffline) void reload();
      wasOffline = false;
    });
    socket.on('disconnect', () => {
      wasOffline = true;
      setOnline(false);
    });
    socket.on('connect_error', (err) => {
      wasOffline = true;
      setOnline(false);
      if (err.message === 'Service unavailable') retry = setTimeout(() => socket.connect(), 5000);
    });
    socket.on(CHAT_MESSAGE, ({ message, conversation: c }: MessageEvent) => {
      upsertConversation(c);
      if (c.id !== activeId) return;
      mergeMessage(message);
      if (message.senderId !== userId) void markRead();
    });
    socket.on(CHAT_READ, (event: ReadEvent) => {
      if (event.conversationId !== activeId || event.readerId === userId) return;
      setActive((c) => c && { ...c, ...(role === 'buyer' ? { sellerReadAt: event.readAt } : { buyerReadAt: event.readAt }) });
    });
    return () => {
      clearTimeout(retry);
      socket.disconnect();
    };
  }, [token, userId, role, activeId, upsertConversation, mergeMessage, markRead, reload]);

  // Gửi: hiện tin tạm "đang gửi" → upload ảnh (nếu có) → POST; lỗi → "Không gửi được · Thử lại" (cùng clientId, không tạo trùng)
  const send = async (draft: Draft, clientId: string = crypto.randomUUID()) => {
    if (!activeId) return;
    const local = draft.file ? URL.createObjectURL(draft.file) : draft.imageUrl;
    const temp: Item = {
      id: clientId, clientId, conversationId: activeId, senderId: userId, productId: null,
      text: draft.text ?? null, imageUrl: local ?? null, createdAt: new Date().toISOString(), status: 'sending', draft,
    };
    setItems((current) => [...current.filter((m) => m.clientId !== clientId), temp]);
    try {
      if (draft.file) {
        const form = new FormData();
        form.append('files', draft.file);
        const { urls } = await api<{ urls: string[] }>('/media/images', { method: 'POST', token, body: form });
        draft = { imageUrl: urls[0] }; // đã upload: gửi lại không upload lần nữa
      }
      mergeMessage(await api<ChatMessage>(`${path(activeId)}/messages`, { method: 'POST', token, body: JSON.stringify({ ...draft, clientId }) }));
    } catch {
      setItems((current) => current.map((m) => (m.clientId === clientId && m.status ? { ...m, status: 'failed', draft } : m)));
    }
  };

  const loadOlder = async () => {
    if (!activeId || !items.length) return;
    const page = await api<{ items: ChatMessage[]; hasMore: boolean }>(
      `${path(activeId)}/messages?before=${encodeURIComponent(items[0].createdAt)}`,
      { token },
    ).catch(() => null);
    if (!page) return setError('Không tải được tin cũ hơn, thử lại sau.');
    setItems((current) => [...page.items, ...current]);
    setHasMore(page.hasMore);
  };

  return {
    active, items, hasMore, online, error, setError, send, loadOlder,
    partnerReadAt: active ? (role === 'buyer' ? active.sellerReadAt : active.buyerReadAt) : null,
    retry: (m: Item) => m.draft && void send(m.draft, m.clientId!),
  };
}

export function ChatApp({
  token,
  userId,
  role,
  basePath,
  search,
  conversations,
  active: initialActive,
  messages: initialMessages,
  product,
}: {
  token: string;
  userId: string;
  role: Role;
  basePath: string;
  search: string;
  conversations: Conversation[];
  active: Conversation | null;
  messages: { items: ChatMessage[]; hasMore: boolean } | null;
  product: ChatProduct | null;
}) {
  const [list, setList] = useState(conversations);
  const chat = useConversation({
    token, userId, role, conversation: initialActive, messages: initialMessages,
    onConversation: (c) =>
      setList((current) => [c, ...current.filter((x) => x.id !== c.id)].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))),
  });
  const { active } = chat;

  const shop = role === 'buyer';
  return (
    <div className="mx-auto flex h-[calc(100dvh-190px)] min-h-120 w-full max-w-page overflow-hidden rounded-md bg-surface md:h-[calc(100dvh-140px)]">
      {/* Danh sách hội thoại (mobile: ẩn khi đang mở 1 hội thoại) */}
      <aside className={cx('w-full flex-col border-r border-border md:flex md:w-82 md:shrink-0', active ? 'hidden' : 'flex')}>
        <div className="flex flex-col gap-3 p-4">
          <h1 className="text-h2">Tin nhắn</h1>
          <form action={basePath} className="flex h-9 items-center gap-2 rounded-sm bg-page px-3">
            <Search className="size-4 text-fg-muted" />
            <input name="q" defaultValue={search} placeholder={shop ? 'Tìm theo tên shop' : 'Tìm theo tên khách'} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-fg-muted" />
          </form>
        </div>
        <nav className="flex-1 overflow-y-auto">
          {list.length === 0 && (
            <p className="px-4 py-6 text-center text-fg-secondary">{search ? 'Không tìm thấy hội thoại phù hợp.' : 'Chưa có hội thoại nào.'}</p>
          )}
          {list.map((c) => {
            const unread = myUnread(c, role);
            return (
              <Link
                key={c.id}
                href={`${basePath}?c=${c.id}${search ? `&q=${encodeURIComponent(search)}` : ''}`}
                className={cx('flex gap-3 px-4 py-3 hover:bg-page', c.id === active?.id && 'bg-brand-subtle hover:bg-brand-subtle')}
              >
                <Avatar shop={shop} />
                <span className="min-w-0 flex-1">
                  <span className={cx('block truncate', unread ? 'font-semibold' : 'font-medium')}>{partnerName(c, role)}</span>
                  <span className={cx('line-clamp-2 text-caption', unread ? 'text-fg' : 'text-fg-secondary')}>{c.lastMessage ?? 'Bắt đầu trò chuyện'}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-caption text-fg-muted">{listTime(c.lastMessageAt)}</span>
                  {unread > 0 && <span className="rounded-full bg-error px-1.5 text-[11px] font-semibold text-on-brand">{unread > 99 ? '99+' : unread}</span>}
                </span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Khung chat */}
      <section className={cx('min-w-0 flex-1 flex-col', active ? 'flex' : 'hidden md:flex')}>
        {active ? (
          <>
            <header className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Link href={basePath} className="text-fg-secondary md:hidden" aria-label="Quay lại danh sách">
                <ArrowLeft className="size-5" />
              </Link>
              <Avatar shop={shop} />
              <p className="min-w-0 flex-1 truncate font-semibold">{partnerName(active, role)}</p>
              {shop && (
                <Link href={`/shop/${active.sellerId}`} className="shrink-0 font-medium text-brand hover:underline">
                  Xem shop ›
                </Link>
              )}
            </header>
            <ChatBody chat={chat} userId={userId} product={product} />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={MessageCircle}
              title={list.length ? 'Chọn một hội thoại' : 'Chưa có tin nhắn'}
              description={shop ? 'Bấm "Chat với shop" ở trang sản phẩm hoặc trang shop để bắt đầu.' : 'Tin nhắn khách hỏi shop sẽ hiện ở đây.'}
            />
          </div>
        )}
      </section>
    </div>
  );
}

// Banner mất kết nối + tin nhắn + ô nhập (dùng chung trang chat và widget)
export function ChatBody({ chat, userId, product, compact }: { chat: ReturnType<typeof useConversation>; userId: string; product: ChatProduct | null; compact?: boolean }) {
  return (
    <>
      {!chat.online && (
        <p role="status" className="flex items-center gap-2 bg-warning-subtle px-4 py-2 text-caption text-warning">
          <WifiOff className="size-4 shrink-0" />
          Mất kết nối — đang thử kết nối lại… Tin nhắn chưa gửi sẽ hiện nút Thử lại.
        </p>
      )}
      <Messages
        items={chat.items}
        hasMore={chat.hasMore}
        userId={userId}
        partnerReadAt={chat.partnerReadAt}
        product={product}
        error={chat.error}
        compact={compact}
        onLoadOlder={chat.loadOlder}
        onRetry={chat.retry}
      />
      <Composer onSend={chat.send} onError={chat.setError} compact={compact} />
    </>
  );
}

function Avatar({ shop }: { shop: boolean }) {
  const Icon = shop ? Store : UserIcon;
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-page text-fg-secondary">
      <Icon className="size-5" />
    </span>
  );
}

function Messages({
  items,
  hasMore,
  userId,
  partnerReadAt,
  product,
  error,
  compact,
  onLoadOlder,
  onRetry,
}: {
  items: Item[];
  hasMore: boolean;
  userId: string;
  partnerReadAt: string | null;
  product: ChatProduct | null;
  error?: string;
  compact?: boolean;
  onLoadOlder: () => void;
  onRetry: (message: Item) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastId = items.at(-1)?.id;
  // Tin mới ở cuối → cuộn xuống; tải tin cũ (thêm ở đầu) không cuộn
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [lastId]);

  // "Đã xem" chỉ ở tin cuối cùng của mình mà bên kia đã đọc
  const seenId = partnerReadAt
    ? items.findLast((m) => m.senderId === userId && !m.status && m.createdAt <= partnerReadAt)?.id
    : undefined;

  return (
    <div ref={ref} className="flex flex-1 flex-col gap-3 overflow-y-auto bg-page px-4 py-4">
      {hasMore && (
        <button type="button" onClick={onLoadOlder} className="self-center text-caption font-medium text-brand hover:underline">
          Xem tin nhắn cũ hơn
        </button>
      )}
      {error && <p className="self-center text-caption text-error">{error}</p>}
      {product && (
        <Link href={`/products/${product.id}`} className="flex max-w-80 gap-3 self-end rounded-md border border-border bg-surface p-2.5 hover:border-brand">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt="" className="size-12 shrink-0 rounded-sm object-cover" />
          ) : (
            <span className="size-12 shrink-0 rounded-sm bg-page" />
          )}
          <span className="min-w-0">
            <span className="block truncate text-caption">{product.name}</span>
            <span className="block text-caption font-semibold text-brand">{formatPrice(product.price)}</span>
            <span className="block text-[11px] text-fg-muted">Đang hỏi về sản phẩm này</span>
          </span>
        </Link>
      )}
      {items.length === 0 && <p className="m-auto text-fg-secondary">Gửi tin nhắn đầu tiên để bắt đầu trò chuyện.</p>}
      {items.map((m, index) => {
        const mine = m.senderId === userId;
        const newDay = index === 0 || !sameDay(new Date(items[index - 1].createdAt), new Date(m.createdAt));
        return (
          <Fragment key={m.clientId ?? m.id}>
            {newDay && <p className="self-center text-caption text-fg-muted">{dayLabel(m.createdAt)}</p>}
            <div className={cx('flex max-w-[80%] flex-col gap-1', !compact && 'md:max-w-[65%]', mine ? 'items-end self-end' : 'items-start self-start')}>
              {m.imageUrl && (
                <a href={m.imageUrl} target="_blank" rel="noreferrer" className={cx(m.status && 'opacity-60')}>
                  <img src={m.imageUrl} alt="Ảnh" onLoad={() => index === items.length - 1 && ref.current?.scrollTo({ top: ref.current.scrollHeight })} className="max-h-60 max-w-60 rounded-md object-cover" />
                </a>
              )}
              {m.text && (
                <p
                  className={cx(
                    'rounded-md px-3.5 py-2.5 break-words whitespace-pre-line',
                    mine ? 'bg-brand text-on-brand' : 'border border-border bg-surface',
                    m.status && 'opacity-60',
                  )}
                >
                  {m.text}
                </p>
              )}
              {m.status === 'failed' ? (
                <button type="button" onClick={() => onRetry(m)} className="text-caption text-error hover:underline">
                  Không gửi được · Thử lại
                </button>
              ) : (
                <span className="text-[11px] text-fg-muted">
                  {m.status === 'sending' ? 'Đang gửi…' : time(m.createdAt)}
                  {m.id === seenId && ' · Đã xem'}
                </span>
              )}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

// Ô nhập: Enter gửi, Shift+Enter xuống dòng; ảnh JPG/PNG/WebP ≤ 5MB
function Composer({ onSend, onError, compact }: { onSend: (draft: Draft) => void; onError: (error?: string) => void; compact?: boolean }) {
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSend({ text: value });
    setText('');
  };

  const pickImage = (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_IMAGE) return onError('Ảnh phải là JPG, PNG hoặc WebP, tối đa 5MB.');
    onError(undefined);
    onSend({ file });
  };

  return (
    <form onSubmit={submit} className={cx('flex items-end border-t border-border', compact ? 'gap-2 px-3 py-2.5' : 'gap-3 px-4 py-3')}>
      <button type="button" onClick={() => fileRef.current?.click()} className="pb-2 text-fg-secondary hover:text-brand" aria-label="Gửi ảnh">
        <ImageIcon className="size-6" />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => {
          pickImage(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
        }}
        rows={1}
        maxLength={1000}
        placeholder={compact ? 'Nhập tin nhắn...' : 'Nhập tin nhắn... (Enter để gửi)'}
        className="max-h-32 min-h-10 flex-1 resize-none rounded-full bg-page px-4 py-2.5 outline-none placeholder:text-fg-muted"
      />
      <button type="submit" disabled={!text.trim()} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand disabled:opacity-50" aria-label="Gửi">
        <SendHorizontal className="size-5" />
      </button>
    </form>
  );
}
