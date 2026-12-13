import { describe, expect, it, vi } from 'vitest';
import { FollowService } from './follow.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('FollowService', () => {
  it('rejects following yourself or a non-seller', async () => {
    const findUnique = vi.fn().mockResolvedValue({ role: 'BUYER' });
    const createMany = vi.fn();
    const service = new FollowService({ user: { findUnique }, shopFollow: { createMany } } as unknown as PrismaService);

    await expect(service.follow('u1', 'u1')).rejects.toMatchObject({ status: 400 });
    await expect(service.follow('u1', 'buyer')).rejects.toMatchObject({ status: 404 });
    expect(createMany).not.toHaveBeenCalled();
  });

  it('follows a seller idempotently and returns status', async () => {
    const createMany = vi.fn();
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue({ role: 'SELLER' }) },
      shopFollow: { createMany, findUnique: vi.fn(), count: vi.fn() },
      $transaction: vi.fn().mockResolvedValue([{ followerId: 'u1' }, 3]),
    } as unknown as PrismaService;
    const service = new FollowService(prisma);

    await expect(service.follow('u1', 's1')).resolves.toEqual({ following: true, followers: 3 });
    expect(createMany).toHaveBeenCalledWith({ data: { followerId: 'u1', sellerId: 's1' }, skipDuplicates: true });
  });
});
