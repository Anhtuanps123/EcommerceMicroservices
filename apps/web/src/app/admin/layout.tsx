import Link from 'next/link';
import { Tags } from 'lucide-react';

// Figma: Sidebar "Quản trị" 220 + Content; < lg bỏ sidebar (1 mục)
export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <div className="flex items-start gap-6">
      <aside className="hidden w-55 shrink-0 flex-col gap-1 rounded-md bg-surface p-3 lg:flex">
        <p className="px-3 py-2 text-caption font-semibold text-fg-muted uppercase">Quản trị</p>
        <Link href="/admin/categories" className="flex h-10 items-center gap-3 rounded-sm bg-brand-subtle px-3 font-medium text-brand">
          <Tags className="size-5" />
          Danh mục
        </Link>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
    </div>
  );
}
