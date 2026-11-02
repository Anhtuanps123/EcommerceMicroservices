import Link from 'next/link';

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

export function Footer() {
  return (
    <footer className="flex flex-col items-center gap-8 border-t-4 border-brand bg-surface px-6 pt-10 pb-6">
      <div className="grid w-full max-w-page grid-cols-4 gap-12">
        <div className="flex flex-col gap-2">
          <h3 className="text-h3">MarketHub</h3>
          <p className="text-fg-secondary">Nền tảng thương mại điện tử đa người bán.</p>
          <p className="text-fg-secondary">Đồ án kiến trúc Microservices.</p>
        </div>
        {columns.map((column) => (
          <div key={column.title} className="flex flex-col gap-2">
            <h3 className="text-h3">{column.title}</h3>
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
