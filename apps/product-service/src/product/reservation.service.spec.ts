import { describe, expect, it, vi } from 'vitest';
import { ProductService } from './product.service.js';

describe('Stock reservation recovery', () => {
  it('releases an expired reservation only once', async () => {
    const reservation = { id: 'reservation-1', status: 'HELD', items: [{ productId: 'product-1', quantity: 2 }] };
    const increment = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      stockReservation: {
        findUnique: vi.fn().mockImplementation(async () => reservation),
        updateMany: vi.fn().mockImplementation(async () => {
          if (reservation.status !== 'HELD') return { count: 0 };
          reservation.status = 'RELEASED';
          return { count: 1 };
        }),
      },
      product: { updateMany: increment },
    };
    const prisma = { $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx) };
    const cache = { invalidate: vi.fn() };
    const service = new ProductService(prisma as never, cache as never, {} as never);

    await service.releaseReservation(reservation.id);
    await service.releaseReservation(reservation.id);

    expect(increment).toHaveBeenCalledTimes(1);
    expect(increment).toHaveBeenCalledWith({ where: { id: 'product-1' }, data: { stock: { increment: 2 } } });
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('returns the saved snapshot for a repeated reserve request', async () => {
    const items = [{ productId: 'product-1', quantity: 1 }];
    const snapshot = [{ id: 'product-1', name: 'Item', price: '100', sellerId: 'seller-1' }];
    const prisma = { stockReservation: { findUnique: vi.fn().mockResolvedValue({ status: 'HELD', items, snapshot }) }, $transaction: vi.fn() };
    const service = new ProductService(prisma as never, { invalidate: vi.fn() } as never, {} as never);

    await expect(service.reserve({ items, reservationId: 'same-id' })).resolves.toEqual(snapshot);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
