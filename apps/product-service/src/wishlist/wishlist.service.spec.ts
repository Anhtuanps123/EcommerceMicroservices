import { describe, expect, it, vi } from 'vitest';
import { WishlistService } from './wishlist.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('WishlistService', () => {
  it('rejects a missing product and adds idempotently', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'p1' });
    const createMany = vi.fn();
    const service = new WishlistService({ product: { findUnique }, wishlist: { createMany } } as unknown as PrismaService);

    await expect(service.add('u1', 'missing')).rejects.toMatchObject({ status: 404 });
    await expect(service.add('u1', 'p1')).resolves.toEqual({ liked: true });
    expect(createMany).toHaveBeenCalledWith({ data: { userId: 'u1', productId: 'p1' }, skipDuplicates: true });
  });

  it('removes only the current user row', async () => {
    const deleteMany = vi.fn();
    const service = new WishlistService({ wishlist: { deleteMany } } as unknown as PrismaService);
    await service.remove('u1', 'p1');
    expect(deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', productId: 'p1' } });
  });
});
