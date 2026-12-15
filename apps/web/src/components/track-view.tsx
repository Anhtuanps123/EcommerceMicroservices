'use client';

import { useEffect } from 'react';
import { recordView } from '@/lib/recent-actions';

// Ghi "xem gần đây" sau khi trang chi tiết hiển thị (cookie chỉ ghi được trong Server Action)
export function TrackView({ productId }: { productId: string }) {
  useEffect(() => {
    void recordView(productId);
  }, [productId]);
  return null;
}
