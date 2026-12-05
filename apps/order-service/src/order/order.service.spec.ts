import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderService } from './order.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { ProductClient } from '../product/product.client.js';
import type { EventsService } from '../events/events.service.js';
import type { ConfigService } from '@nestjs/config';
import type { VoucherService } from '../voucher/voucher.service.js';
import { Prisma } from '../generated/prisma/client.js';

afterEach(() => vi.unstubAllGlobals());

describe('OrderService address check', () => {
  it('rejects an address outside the buyer account before reserving stock', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 404, ok: false }));
    const reserve = vi.fn();
    const service = new OrderService({} as PrismaService, { reserve } as unknown as ProductClient, {} as EventsService,
      { get: () => 'http://auth-service:3001' } as unknown as ConfigService, {} as VoucherService);

    await expect(service.create('buyer-a', { addressId: 'address-of-buyer-b' }, 'Bearer token')).rejects.toMatchObject({ status: 400 });
    expect(fetch).toHaveBeenCalledWith('http://auth-service:3001/auth/addresses/address-of-buyer-b', { headers: { authorization: 'Bearer token' }, signal: expect.any(AbortSignal) });
    expect(reserve).not.toHaveBeenCalled();
  });
});

describe('OrderService idempotency', () => {
  it('replays committed order IDs without reserving stock again', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ recipient: 'A', phone: '1', street: 'S', ward: 'W', district: 'D', province: 'P' }) }));
    const duplicate = new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: '7.10.1' });
    const prisma = {
      checkoutAttempt: {
        create: vi.fn().mockRejectedValue(duplicate),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'attempt', buyerId: 'buyer', key: '12345678-1234-1234-1234-123456789012', requestHash: '35495a512dd055ad9ce932f4c13ec60380522d3974567af868e08a96f0a55b50', status: 'COMMITTED', orderIds: ['order-1'], expiresAt: new Date(Date.now() + 1000) }),
      },
      order: { findMany: vi.fn().mockResolvedValue([{ id: 'order-1', items: [] }]) },
    };
    const products = { reserve: vi.fn() };
    const service = new OrderService(prisma as never, products as never, {} as never, { get: () => 'http://auth-service:3001' } as never, {} as never);
    const dto = { addressId: 'address-1' };
    // Same digest as JSON.stringify({ addressId, buyNow: undefined, vouchers: [] }).
    const { createHash } = await import('node:crypto');
    prisma.checkoutAttempt.findUniqueOrThrow.mockResolvedValueOnce({
      id: 'attempt', buyerId: 'buyer', key: '12345678-1234-1234-1234-123456789012',
      requestHash: createHash('sha256').update(JSON.stringify({ addressId: 'address-1', buyNow: undefined, vouchers: [] })).digest('hex'),
      status: 'COMMITTED', orderIds: ['order-1'], expiresAt: new Date(Date.now() + 1000),
    });

    const result = await service.create('buyer', dto, 'Bearer token', '12345678-1234-1234-1234-123456789012');
    expect(result).toEqual([{ id: 'order-1', items: [] }]);
    expect(products.reserve).not.toHaveBeenCalled();
  });
});

describe('OrderService voucher selection', () => {
  it('returns 400 before reserving stock when one code is submitted for two shops', async () => {
    const reserve = vi.fn();
    const service = new OrderService({} as never, { reserve } as never, {} as never, {} as never, {} as never);
    await expect(service.create('buyer', { addressId: 'address', vouchers: [
      { sellerId: 'shop-a', code: 'MARKET10' }, { sellerId: 'shop-b', code: 'MARKET10' },
    ] }, 'Bearer token')).rejects.toMatchObject({ status: 400 });
    expect(reserve).not.toHaveBeenCalled();
  });
});
