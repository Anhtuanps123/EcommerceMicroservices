import { Suspense } from 'react';
import { SellerNav } from './seller-nav';

// Figma: Sidebar "Kênh người bán" 220 + Content; < lg: Seller Nav ngang trên Content
export default function SellerLayout({ children }: LayoutProps<'/seller'>) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
      <Suspense fallback={<aside className="h-12 shrink-0 rounded-md bg-surface lg:h-36 lg:w-55" />}>
        <SellerNav />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
    </div>
  );
}
