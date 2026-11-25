import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderService } from './order.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { ProductClient } from '../product/product.client.js';
import type { EventsService } from '../events/events.service.js';
import type { ConfigService } from '@nestjs/config';
import type { VoucherService } from '../voucher/voucher.service.js';

afterEach(() => vi.unstubAllGlobals());

describe('OrderService address check', () => {
  it('rejects an address outside the buyer account before reserving stock', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 404, ok: false }));
    const reserve = vi.fn();
    const service = new OrderService({} as PrismaService, { reserve } as unknown as ProductClient, {} as EventsService,
      { get: () => 'http://auth-service:3001' } as unknown as ConfigService, {} as VoucherService);

    await expect(service.create('buyer-a', { addressId: 'address-of-buyer-b' }, 'Bearer token')).rejects.toMatchObject({ status: 400 });
    expect(fetch).toHaveBeenCalledWith('http://auth-service:3001/auth/addresses/address-of-buyer-b', { headers: { authorization: 'Bearer token' } });
    expect(reserve).not.toHaveBeenCalled();
  });
});
