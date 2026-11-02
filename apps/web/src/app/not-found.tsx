import Link from 'next/link';
import { SearchX } from 'lucide-react';
import { EmptyState, buttonClass } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="rounded-md bg-surface">
      <EmptyState icon={SearchX} title="Không tìm thấy trang" description="Trang hoặc sản phẩm không tồn tại, hoặc đã bị xoá.">
        <Link href="/" className={buttonClass('primary', 'mt-2')}>
          Về trang chủ
        </Link>
      </EmptyState>
    </div>
  );
}
