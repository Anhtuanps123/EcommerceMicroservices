import { describe, expect, it, vi } from 'vitest';
import type { Voucher } from '../generated/prisma/client.js';
import { VoucherService, voucherDiscount, voucherError } from './voucher.service.js';

const day = 86_400_000;
const make = (v: Partial<Record<keyof Voucher, unknown>>) =>
  ({ sellerId: null, type: 'AMOUNT', value: 50000, maxDiscount: null, minOrder: 0, usageLimit: 10, usedCount: 0, startsAt: new Date(Date.now() - day), endsAt: new Date(Date.now() + day), ...v }) as unknown as Voucher;

describe('voucherDiscount', () => {
  it('AMOUNT không vượt tạm tính', () => expect(voucherDiscount(make({ value: 50000 }), 30000, 30000)).toEqual({ discount: 30000, shippingDiscount: 0 }));
  it('PERCENT có giảm tối đa', () => expect(voucherDiscount(make({ type: 'PERCENT', value: 10, maxDiscount: 20000 }), 300000, 0).discount).toBe(20000));
  it('FREESHIP chỉ giảm phí ship', () => expect(voucherDiscount(make({ type: 'FREESHIP', value: 50000 }), 100000, 30000)).toEqual({ discount: 0, shippingDiscount: 30000 }));
});

describe('voucherError', () => {
  it('shop khác', () => expect(voucherError(make({ sellerId: 'a' }), 'b', 100)).toMatch(/shop/));
  it('hết hạn', () => expect(voucherError(make({ endsAt: new Date(Date.now() - 1000) }), 'b', 100)).toMatch(/hết hạn/));
  it('hết lượt', () => expect(voucherError(make({ usedCount: 10 }), 'b', 100)).toMatch(/hết lượt/));
  it('chưa đủ đơn tối thiểu', () => expect(voucherError(make({ minOrder: 200000 }), 'b', 100000)).toMatch(/tối thiểu/));
  it('hợp lệ', () => expect(voucherError(make({ sellerId: 'b' }), 'b', 100)).toBeNull());
});

describe('VoucherService.remove', () => {
  it('keeps a used voucher and its usage history', async () => {
    const prisma = { voucher: { findUnique: vi.fn().mockResolvedValue({ id: 'voucher', sellerId: 'seller', usedCount: 1 }), delete: vi.fn(), deleteMany: vi.fn().mockResolvedValue({ count: 0 }) } };
    const service = new VoucherService(prisma as never);
    await expect(service.remove('voucher', { sub: 'seller', role: 'SELLER' } as never)).rejects.toMatchObject({ status: 400 });
    expect(prisma.voucher.delete).not.toHaveBeenCalled();
    expect(prisma.voucher.deleteMany).toHaveBeenCalledWith({ where: { id: 'voucher', usedCount: 0, usages: { none: {} } } });
  });
});
