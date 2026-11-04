'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Package, ShoppingBag } from 'lucide-react';
import { cx } from '@/components/ui';

const ITEMS = [
  { href: '/seller/products', label: 'Sản phẩm', icon: Package },
  { href: '/seller/orders', label: 'Đơn hàng', icon: ShoppingBag },
];

export function SellerNav() {
  const pathname = usePathname();
  return (
    <aside className="flex w-55 shrink-0 flex-col gap-1 rounded-md bg-surface p-3">
      <p className="px-3 py-2 text-caption font-semibold text-fg-muted uppercase">Kênh người bán</p>
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cx('flex h-10 items-center gap-3 rounded-sm px-3', pathname.startsWith(href) ? 'bg-brand-subtle font-medium text-brand' : 'hover:bg-muted')}
        >
          <Icon className="size-5" />
          {label}
        </Link>
      ))}
    </aside>
  );
}
