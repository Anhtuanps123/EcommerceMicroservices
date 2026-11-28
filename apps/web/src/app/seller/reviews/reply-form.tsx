'use client';

import { useState, useTransition } from 'react';
import { replyReview } from '@/lib/review-actions';
import { Button } from '@/components/ui';

export function ReplyForm({ reviewId }: { reviewId: string }) {
  const [reply, setReply] = useState('');
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await replyReview(reviewId, reply);
      setError(result.error);
    });

  return (
    <div className="flex flex-col gap-2">
      <textarea
        value={reply}
        maxLength={1000}
        rows={2}
        onChange={(event) => setReply(event.target.value)}
        placeholder="Phản hồi người mua..."
        className="w-full rounded-sm border border-border px-3 py-2 outline-none focus:border-brand"
      />
      {error && <p className="text-caption text-error">{error}</p>}
      <Button className="h-9 self-end" disabled={pending || !reply.trim()} onClick={submit}>
        {pending ? 'Đang gửi...' : 'Gửi phản hồi'}
      </Button>
    </div>
  );
}
