'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from './ui';

// Thanh công cụ hoá đơn (ẩn khi in): quay lại + In / Lưu PDF (hộp thoại in của trình duyệt)
export function InvoiceToolbar() {
  const router = useRouter();
  return (
    <div className="flex justify-between gap-3 print:hidden">
      <Button variant="ghost" className="border border-border bg-surface" onClick={() => router.back()}>
        <ArrowLeft className="size-4" />
        Quay lại
      </Button>
      <Button onClick={() => window.print()}>
        <Printer className="size-4" />
        In / Lưu PDF
      </Button>
    </div>
  );
}
