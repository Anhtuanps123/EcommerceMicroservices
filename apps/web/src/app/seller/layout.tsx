import { Suspense } from 'react';
import { SellerNav } from './seller-nav';

// Figma: Sidebar "Kênh người bán" 220 + Content
export default function SellerLayout({ children }: LayoutProps<'/seller'>) {
  return (
    <div className="flex items-start gap-6">
      <Suspense fallback={<aside className="h-36 w-55 shrink-0 rounded-md bg-surface" />}>
        <SellerNav />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
    </div>
  );
}
