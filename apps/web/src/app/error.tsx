'use client';

import { ServerCrash } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';

// Lỗi khi render (Gateway / service tắt...) → cho thử lại thay vì trang trắng
export default function Error({ retry }: { retry: () => void }) {
  return (
    <div className="rounded-md bg-surface">
      <EmptyState icon={ServerCrash} title="Không tải được dữ liệu" description="Máy chủ đang bận hoặc mất kết nối, thử lại sau.">
        <Button className="mt-2" onClick={retry}>
          Thử lại
        </Button>
      </EmptyState>
    </div>
  );
}
