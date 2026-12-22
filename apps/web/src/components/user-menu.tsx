'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Heart, History, Image, MessageCircle, RotateCcw, ShoppingBag, Store, Star, User as UserIcon } from 'lucide-react';
import { logout } from '@/lib/auth-actions';
import type { User } from '@/lib/types';
import { Badge } from './ui';

// Menu user (Figma: User Menu overlay) — mục theo role
export function UserMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Click ra ngoài → đóng
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const items = [
    { href: '/chat/ai', label: 'Trợ lý Market', icon: MessageCircle },
    { href: '/account', label: 'Tài khoản', icon: UserIcon },
    { href: '/orders', label: 'Đơn hàng của tôi', icon: ShoppingBag },
    { href: '/returns', label: 'Trả hàng / Hoàn tiền', icon: RotateCcw },
    { href: '/account/wishlist', label: 'Sản phẩm yêu thích', icon: Heart },
    { href: '/recent', label: 'Đã xem gần đây', icon: History },
    { href: '/account/following', label: 'Shop đang theo dõi', icon: Star },
    user.role === 'SELLER' && { href: '/seller/products', label: 'Kênh người bán', icon: Store, badge: 'SELLER' },
    user.role === 'ADMIN' && { href: '/admin/categories', label: 'Quản lý danh mục', icon: Image, badge: 'ADMIN' },
  ].filter((item) => item !== false);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 font-medium hover:opacity-80"
        aria-expanded={open}
        aria-label="Tài khoản"
      >
        <UserIcon className="size-6" />
        <span className="hidden lg:inline">{user.fullName ?? user.email}</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 z-20 mt-3 flex w-65 flex-col rounded-md border border-border bg-surface py-2 text-fg shadow-popover">
          <div className="px-4 pt-2 pb-3">
            <p className="font-medium">{user.fullName ?? user.email}</p>
            <p className="text-caption text-fg-secondary">{user.email}</p>
          </div>
          <hr className="border-border" />
          {items.map(({ href, label, icon: Icon, badge }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="flex h-10 items-center gap-3 px-4 hover:bg-muted">
              <Icon className="size-6" />
              <span className="flex-1">{label}</span>
              {badge && <Badge>{badge}</Badge>}
            </Link>
          ))}
          <hr className="border-border" />
          <form action={logout}>
            <button className="flex h-10 w-full items-center px-4 text-error hover:bg-muted">Đăng xuất</button>
          </form>
        </div>
      )}
    </div>
  );
}
