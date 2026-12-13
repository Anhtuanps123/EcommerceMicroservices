import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { StatsService } from './stats.service.js';

const setup = (createError?: Error) => {
  const tx = {
    processedEvent: { create: createError ? vi.fn().mockRejectedValue(createError) : vi.fn() },
    product: { updateMany: vi.fn() },
    $executeRaw: vi.fn(),
  };
  const prisma = { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) };
  return { tx, service: new StatsService(prisma as never, {} as never, {} as never) };
};
const delivered = { eventId: 'e1', to: 'DELIVERED', items: [{ productId: 'p1', quantity: 2 }, { productId: 'p2', quantity: 1 }] };

describe('StatsService.apply', () => {
  it('đơn DELIVERED → cộng soldCount từng item', async () => {
    const { tx, service } = setup();
    await expect(service.apply('order.status_changed', delivered as never)).resolves.toBe(true);
    expect(tx.processedEvent.create).toHaveBeenCalledWith({ data: { eventId: 'e1' } });
    expect(tx.product.updateMany).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { soldCount: { increment: 2 } } });
    expect(tx.product.updateMany).toHaveBeenCalledTimes(2);
  });

  it('trạng thái khác DELIVERED / thiếu eventId → bỏ qua', async () => {
    const { tx, service } = setup();
    await expect(service.apply('order.status_changed', { ...delivered, to: 'SHIPPING' } as never)).resolves.toBe(false);
    await expect(service.apply('order.status_changed', { ...delivered, eventId: undefined } as never)).resolves.toBe(false);
    expect(tx.processedEvent.create).not.toHaveBeenCalled();
  });

  it('review.created → cập nhật điểm bằng SQL nguyên tử', async () => {
    const { tx, service } = setup();
    await expect(service.apply('review.created', { eventId: 'e2', reviewId: 'r', productId: 'p1', rating: 4 })).resolves.toBe(true);
    expect(tx.$executeRaw).toHaveBeenCalledOnce();
  });

  it('event đã xử lý (P2002) → không cộng lần 2', async () => {
    const { tx, service } = setup(new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'x' }));
    await expect(service.apply('order.status_changed', delivered as never)).resolves.toBe(false);
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
});
