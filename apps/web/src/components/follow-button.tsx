'use client';

import { usePathname } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Plus } from 'lucide-react';
import { setFollowing } from '@/lib/wishlist-actions';
import type { FollowStatus } from '@/lib/types';
import { Button } from './ui';

// Nút Theo dõi shop + số người theo dõi; chưa đăng nhập → Server Action chuyển sang login
export function FollowButton({ sellerId, initial, compact }: { sellerId: string; initial: FollowStatus; compact?: boolean }) {
  const pathname = usePathname();
  const [status, setStatus] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      setError(undefined);
      const result = await setFollowing(sellerId, !status.following, pathname);
      if (!result) return; // đã chuyển sang login
      if (result.status) setStatus(result.status);
      else setError(result.error);
    });

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant={status.following ? 'secondary' : 'primary'} disabled={pending} onClick={toggle}>
        {status.following ? <Check className="size-4" /> : <Plus className="size-4" />}
        {status.following ? 'Đang theo dõi' : 'Theo dõi'}
      </Button>
      {!compact && <span className="text-caption text-fg-secondary">{status.followers} người theo dõi</span>}
      {error && <span className="text-caption text-error">{error}</span>}
    </div>
  );
}
