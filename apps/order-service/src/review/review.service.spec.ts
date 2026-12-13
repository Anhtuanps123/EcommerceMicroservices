import { describe, expect, it, vi } from 'vitest';
import { ReviewService } from './review.service.js';

const item = (status: string, buyerId = 'buyer') => ({ id: 'item', orderId: 'order', productId: 'p', variantLabel: null, order: { buyerId, sellerId: 'seller', status } });
const setup = (prisma: Record<string, unknown>, events = { enqueue: vi.fn() }) => new ReviewService(prisma as never, events as never);

describe('ReviewService.create', () => {
  it('đơn chưa giao → 400', async () => {
    const service = setup({ orderItem: { findUnique: vi.fn().mockResolvedValue(item('SHIPPING')) } });
    await expect(service.create({ orderItemId: 'item', rating: 5 }, 'buyer')).rejects.toThrow(/đã giao/);
  });

  it('không phải buyer của đơn → 403', async () => {
    const service = setup({ orderItem: { findUnique: vi.fn().mockResolvedValue(item('DELIVERED', 'other')) } });
    await expect(service.create({ orderItemId: 'item', rating: 5 }, 'buyer')).rejects.toThrow(/Forbidden/);
  });

  it('tạo review + outbox review.created cùng transaction', async () => {
    const review = { id: 'r', productId: 'p', rating: 4 };
    const tx = { review: { create: vi.fn().mockResolvedValue(review) } };
    const events = { enqueue: vi.fn() };
    const service = setup({ orderItem: { findUnique: vi.fn().mockResolvedValue(item('DELIVERED')) }, $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) }, events);
    await expect(service.create({ orderItemId: 'item', rating: 4 }, 'buyer')).resolves.toBe(review);
    expect(events.enqueue).toHaveBeenCalledWith(tx, 'review.created', { reviewId: 'r', productId: 'p', rating: 4 });
  });
});

describe('ReviewService.listByProduct', () => {
  it('tính trung bình, phân bố, ẩn buyerId khi ẩn danh', async () => {
    const service = setup({
      review: {
        findMany: vi.fn().mockResolvedValue([{ id: 'r', buyerId: 'b', anonymous: true }]),
        count: vi.fn().mockResolvedValue(3),
        groupBy: vi.fn().mockResolvedValue([{ rating: 5, _count: 2 }, { rating: 4, _count: 1 }]),
      },
    });
    const result = await service.listByProduct({ productId: 'p', page: 1, limit: 10 });
    expect(result.summary).toEqual({ average: 4.7, count: 3, distribution: [0, 0, 0, 1, 2] });
    expect(result.items[0].buyerId).toBeNull();
  });
});
