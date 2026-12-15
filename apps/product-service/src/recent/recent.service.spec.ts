import { describe, expect, it, vi } from 'vitest';
import { RecentService } from './recent.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('RecentService', () => {
  it('rejects a missing product, upserts and trims to 20', async () => {
    const recentView = {
      upsert: vi.fn(),
      findMany: vi.fn().mockResolvedValue([{ productId: 'old' }]),
      deleteMany: vi.fn(),
    };
    const findUnique = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'p1' });
    const service = new RecentService({ product: { findUnique }, recentView } as unknown as PrismaService);

    await expect(service.record('u1', 'missing')).rejects.toMatchObject({ status: 404 });
    await expect(service.record('u1', 'p1')).resolves.toEqual({ viewed: true });
    expect(recentView.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId_productId: { userId: 'u1', productId: 'p1' } } }));
    expect(recentView.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'u1' }, skip: 20 }));
    expect(recentView.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', productId: { in: ['old'] } } });
  });

  it('merges only existing products, keeping guest order newest first', async () => {
    const upsert = vi.fn((args) => args);
    const service = new RecentService({
      product: { findMany: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'c' }]) },
      recentView: { upsert, findMany: vi.fn().mockResolvedValue([]), deleteMany: vi.fn() },
      $transaction: vi.fn(),
    } as unknown as PrismaService);

    await expect(service.merge('u1', ['a', 'b', 'c'])).resolves.toEqual({ merged: 2 });
    const [first, second] = upsert.mock.calls.map(([args]) => args);
    expect([first.create.productId, second.create.productId]).toEqual(['a', 'c']);
    expect(first.update.viewedAt.getTime()).toBeGreaterThan(second.update.viewedAt.getTime());
  });
});
