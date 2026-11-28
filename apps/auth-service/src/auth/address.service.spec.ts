import { describe, expect, it, vi } from 'vitest';
import { AddressService } from './address.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('AddressService ownership', () => {
  it('does not return or delete another buyer address', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const deleteAddress = vi.fn();
    const prisma = { address: { findFirst, delete: deleteAddress } } as unknown as PrismaService;
    const service = new AddressService(prisma);

    await expect(service.findOne('buyer-a', 'address-of-buyer-b')).rejects.toMatchObject({ status: 404 });
    await expect(service.remove('buyer-a', 'address-of-buyer-b')).rejects.toMatchObject({ status: 404 });
    expect(findFirst).toHaveBeenCalledWith({ where: { id: 'address-of-buyer-b', userId: 'buyer-a' } });
    expect(deleteAddress).not.toHaveBeenCalled();
  });
});
