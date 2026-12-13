import { MessageCircle } from 'lucide-react';
import { openChat } from '@/lib/chat-actions';
import { buttonClass } from './ui';

// "Chat với shop" (chi tiết sản phẩm, trang shop) → Server Action mở hội thoại
export function ChatButton({ sellerId, productId, next, className }: { sellerId: string; productId?: string; next: string; className?: string }) {
  return (
    <form action={openChat.bind(null, sellerId, productId, next)}>
      <button type="submit" className={buttonClass('secondary', className)}>
        <MessageCircle className="size-4" />
        Chat với shop
      </button>
    </form>
  );
}
