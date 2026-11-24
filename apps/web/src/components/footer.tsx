'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from './ui';

const columns = [
  {
    title: 'Chăm sóc khách hàng',
    links: [
      ['Trung tâm trợ giúp', '#'],
      ['Hướng dẫn mua hàng', '#'],
      ['Theo dõi đơn hàng', '/orders'],
    ],
  },
  {
    title: 'Bán hàng',
    links: [
      ['Kênh người bán', '/seller/products'],
      ['Đăng sản phẩm', '/seller/products/new'],
      ['Quản lý đơn hàng', '/seller/orders'],
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      ['Đăng nhập', '/login'],
      ['Đăng ký', '/register'],
      ['Quên mật khẩu', '/forgot-password'],
    ],
  },
];

// Trang có thanh dính đáy → mobile không footer
const noFooterOnMobile = ['/cart', '/checkout', '/checkout/success'];

// Mobile: chỉ MarketHub + copyright, md: 2×2, lg: 4 cột
export function Footer() {
  const hideOnMobile = noFooterOnMobile.includes(usePathname());
  return (
    <footer
      className={cx(
        'flex-col items-center gap-6 border-t-4 border-brand bg-surface px-4 pt-6 pb-6 md:gap-8 md:px-6 md:pt-10',
        hideOnMobile ? 'hidden md:flex' : 'flex',
      )}
    >
      <div className="grid w-full max-w-page gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
        <div className="flex flex-col gap-2">
          <h2 className="text-h3">MarketHub</h2>
          <p className="text-fg-secondary">Nền tảng thương mại điện tử đa người bán.</p>
          <p className="text-fg-secondary">Đồ án kiến trúc Microservices.</p>
        </div>
        {columns.map((column) => (
          <div key={column.title} className="hidden flex-col gap-2 md:flex">
            <h2 className="text-h3">{column.title}</h2>
            {column.links.map(([label, href]) => (
              <Link key={label} href={href} className="text-fg-secondary hover:text-brand">
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <p className="text-caption text-fg-muted">© 2026 MarketHub. Dự án học tập.</p>
    </footer>
  );
}
