'use client';

// Thông báo realtime (7.6): Socket.IO qua Gateway → toast góc phải trên + chấm trên Bell, nhận event → refresh trang
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bell, MessageCircle, X } from 'lucide-react';
import { CHAT_MESSAGE, CHAT_READ, ORDER_CREATED, ORDER_PAID, ORDER_STATUS_CHANGED, type OrderPaidEvent, RETURN_CREATED, RETURN_STATUS_CHANGED, type OrderStatusChangedEvent, type ReturnStatusChangedEvent } from '@ecommerce/shared';
import { api, API_URL } from '@/lib/api';
import { formatPrice, ORDER_STATUS, orderCode, PAYMENT_METHOD, RETURN_STATUS } from '@/lib/format';
import type { ChatUnread, Order } from '@/lib/types';

interface Toast {
  id: number;
  title: string;
  body: string;
  href: string;
}

export function Realtime({ token, userId, chatUnread }: { token: string; userId: string; chatUnread: ChatUnread }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [unread, setUnread] = useState(0);
  const [chat, setChat] = useState(chatUnread);

  useEffect(() => {
    const socket = io(API_URL, { auth: { token } });
    const push = (toast: Omit<Toast, 'id'>) => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list.slice(-2), { id, ...toast }]);
      setUnread((count) => count + 1);
      setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 6000);
    };

    // Reconnect: event lúc offline bị mất → refresh lấy lại dữ liệu
    let connected = false;
    socket.on('connect', () => {
      if (connected) router.refresh();
      connected = true;
    });
    // Auth tạm lỗi khi handshake → Socket.IO không tự thử lại lỗi middleware, kết nối lại sau 5s
    let retry: ReturnType<typeof setTimeout> | undefined;
    socket.on('connect_error', (error) => {
      if (error.message === 'Service unavailable') retry = setTimeout(() => socket.connect(), 5000);
    });

    // Buyer vừa tự đặt đơn → không toast, chỉ seller nhận "Đơn hàng mới"
    socket.on(ORDER_CREATED, (order: Order) => {
      if (order.sellerId === userId)
        push({
          title: `Đơn hàng mới ${orderCode(order.id)}`,
          body: `${order.items.reduce((sum, item) => sum + item.quantity, 0)} sản phẩm · ${formatPrice(order.total)}`,
          href: `/seller/orders/${order.id}`,
        });
      router.refresh();
    });

    // Không toast thay đổi do chính mình
    socket.on(ORDER_STATUS_CHANGED, (event: OrderStatusChangedEvent) => {
      if (event.changedBy !== userId)
        push({
          title: `Đơn ${orderCode(event.orderId)}: ${ORDER_STATUS[event.to].label}`,
          body: `${ORDER_STATUS[event.from].label} → ${ORDER_STATUS[event.to].label}`,
          href: event.sellerId === userId ? `/seller/orders/${event.orderId}` : `/orders/${event.orderId}`,
        });
      router.refresh();
    });

    // Thanh toán online (9.6): báo seller đơn đã trả để xác nhận
    socket.on(ORDER_PAID, (event: OrderPaidEvent) => {
      if (event.sellerId === userId)
        push({ title: `Đơn ${orderCode(event.orderId)} đã thanh toán`, body: `Người mua đã trả qua ${PAYMENT_METHOD[event.method]}, có thể xác nhận đơn`, href: `/seller/orders/${event.orderId}` });
      router.refresh();
    });

    // Trả hàng (10.7): báo bên còn lại (SYSTEM tự chấp nhận → báo cả 2)
    const onReturn = (event: ReturnStatusChangedEvent) => {
      if (event.changedBy !== userId)
        push({
          title: event.from ? `Trả hàng đơn ${orderCode(event.orderId)}: ${RETURN_STATUS[event.to].label}` : `Yêu cầu trả hàng đơn ${orderCode(event.orderId)}`,
          body: event.from ? `${RETURN_STATUS[event.from].label} → ${RETURN_STATUS[event.to].label}` : 'Người mua vừa gửi yêu cầu trả hàng / hoàn tiền',
          href: event.sellerId === userId ? `/seller/returns/${event.returnId}` : `/returns/${event.returnId}`,
        });
      router.refresh();
    };
    // Chat (10.9): tin mới / đã đọc → lấy lại tổng số chưa đọc (buyer + seller)
    const onChat = () => void api<ChatUnread>('/chat/unread', { token }).then((count) => {
      setChat(count);
      window.dispatchEvent(new CustomEvent('chat:unread', { detail: count })); // widget chat nổi (10.9d)
    }, () => undefined);
    socket.on(CHAT_MESSAGE, onChat);
    socket.on(CHAT_READ, onChat);
    socket.on(RETURN_CREATED, onReturn);
    socket.on(RETURN_STATUS_CHANGED, onReturn);

    return () => {
      clearTimeout(retry);
      socket.disconnect();
    };
  }, [token, userId, router]);

  const close = (id: number) => setToasts((list) => list.filter((t) => t.id !== id));

  return (
    <>
      <Link href={chat.seller > 0 && !chat.buyer ? '/seller/chat' : '/chat'} className="relative flex size-8 items-center justify-center" aria-label="Tin nhắn">
        <MessageCircle className="size-6" />
        {chat.total > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border border-brand bg-surface px-1 text-[11px] font-semibold text-brand">
            {chat.total > 9 ? '9+' : chat.total}
          </span>
        )}
      </Link>
      <button type="button" onClick={() => setUnread(0)} className="relative flex size-8 items-center justify-center" aria-label="Thông báo">
        <Bell className="size-6" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border border-brand bg-surface px-1 text-[11px] font-semibold text-brand">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <div className="fixed top-4 right-4 left-4 z-50 flex flex-col gap-3 md:top-20 md:right-6 md:left-auto md:w-80" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} role="status" className="flex items-start gap-3 rounded-md border border-border bg-surface p-3 text-fg shadow-popover">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand">
              <Bell className="size-4" />
            </span>
            <Link href={toast.href} onClick={() => close(toast.id)} className="min-w-0 flex-1">
              <p className="truncate font-semibold">{toast.title}</p>
              <p className="truncate text-caption text-fg-secondary">{toast.body}</p>
            </Link>
            <button type="button" onClick={() => close(toast.id)} className="text-fg-muted hover:text-fg" aria-label="Đóng">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
