'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { MergeResult } from '@/lib/guest-cart';

// Kết quả gộp giỏ khách sau đăng nhập (10.12): hiện 1 lần rồi xoá cookie cart_merge
export function MergeNotice({ result }: { result: MergeResult | null }) {
  const [shown, setShown] = useState(result);
  useEffect(() => {
    if (result) document.cookie = 'cart_merge=; Max-Age=0; path=/';
  }, [result]);
  if (!shown) return null;
  return (
    <div role="status" className="flex gap-3 rounded-md bg-brand-subtle px-4 py-3 text-fg">
      <div className="flex flex-1 flex-col gap-1">
        <p className="font-medium">
          Đã chuyển {shown.added} sản phẩm từ giỏ hàng trước khi đăng nhập vào giỏ của bạn
          {shown.skipped.length ? `, ${shown.skipped.length + shown.moreSkipped} sản phẩm không thêm được:` : '.'}
        </p>
        {shown.skipped.map((item, i) => (
          <p key={i} className="text-caption text-fg-secondary">
            • {item.name}: {item.reason}
          </p>
        ))}
        {shown.moreSkipped > 0 && <p className="text-caption text-fg-secondary">• và {shown.moreSkipped} sản phẩm khác</p>}
        {shown.added > 0 && <p className="text-caption text-fg-muted">Số lượng có thể được giảm theo tồn kho hiện tại.</p>}
      </div>
      <button type="button" aria-label="Đóng" onClick={() => setShown(null)} className="self-start text-fg-muted hover:text-fg">
        <X className="size-4" />
      </button>
    </div>
  );
}
