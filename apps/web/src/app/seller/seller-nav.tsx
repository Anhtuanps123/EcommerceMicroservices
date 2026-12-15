'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageCircle, Package, RotateCcw, ShoppingBag, Star, TicketPercent } from 'lucide-react';
import { cx } from '@/components/ui';

const ITEMS = [
  { href: '/seller/products', label: 'Sản phẩm', icon: Package },
  { href: '/seller/orders', label: 'Đơn hàng', icon: ShoppingBag },
  { href: '/seller/vouchers', label: 'Voucher', icon: TicketPercent },
  { href: '/seller/reviews', label: 'Đánh giá', icon: Star },
  { href: '/seller/returns', label: 'Trả hàng', icon: RotateCcw },
  { href: '/seller/chat', label: 'Tin nhắn', icon: MessageCircle },
];

// < lg: Seller Nav 2 tab ngang; lg: sidebar
export function SellerNav() {
  const pathname = usePathname();
  return (
    <aside className="flex shrink-0 overflow-x-auto rounded-md bg-surface lg:w-55 lg:overflow-visible lg:flex-col lg:gap-1 lg:p-3">
      <p className="hidden px-3 py-2 text-caption font-semibold text-fg-muted uppercase lg:block">Kênh người bán</p>
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cx(
            'flex h-12 flex-1 items-center justify-center gap-2 border-b-2 px-3 whitespace-nowrap lg:h-10 lg:flex-none lg:justify-start lg:gap-3 lg:rounded-sm lg:border-b-0',
            pathname.startsWith(href) ? 'border-brand font-medium text-brand lg:bg-brand-subtle' : 'border-transparent hover:text-brand lg:hover:bg-muted lg:hover:text-fg',
          )}
        >
          <Icon className="size-5" />
          {label}
        </Link>
      ))}
    </aside>
  );
}
