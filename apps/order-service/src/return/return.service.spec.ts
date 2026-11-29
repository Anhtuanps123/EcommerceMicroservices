import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { ReturnService } from './return.service.js';

const DAY = 24 * 60 * 60 * 1000;
const D = (n: number) => new Prisma.Decimal(n);
// Đơn 2 × 100.000, mặc định không voucher, miễn ship
const order = (deliveredDaysAgo: number, status = 'DELIVERED', discount = 0) => ({
  id: 'order',
  buyerId: 'buyer',
  sellerId: 'seller',
  status,
  updatedAt: new Date(),
  subtotal: D(200000),
  discount: D(discount),
  total: D(200000 - discount),
  items: [{ id: 'item', name: 'Áo', price: D(100000), quantity: 2 }],
  history: [{ createdAt: new Date(Date.now() - deliveredDaysAgo * DAY) }],
});
const dto = (quantity = 1) => ({ orderId: 'order', items: [{ orderItemId: 'item', quantity }], reason: 'Lỗi', bankName: 'VCB', bankAccount: '0123456', accountHolder: 'A' });
const setup = (prisma: Record<string, unknown>) => new ReturnService({ ...prisma, $transaction: (fn: (tx: unknown) => Promise<unknown>) => fn(prisma) } as never, { enqueue: vi.fn() } as never);
const user = (sub: string) => ({ sub, email: '', role: 'BUYER' as const, sessionVersion: 0 });

describe('ReturnService.create', () => {
  it('quá 7 ngày sau giao → 400', async () => {
    const service = setup({ order: { findUnique: vi.fn().mockResolvedValue(order(8)) } });
    await expect(service.create(dto(), 'buyer')).rejects.toThrow(/7 ngày/);
  });

  it('số lượng vượt đã mua → 400', async () => {
    const service = setup({ order: { findUnique: vi.fn().mockResolvedValue(order(1)) } });
    await expect(service.create(dto(3), 'buyer')).rejects.toThrow(/chỉ mua 2/);
  });

  it('hợp lệ → refundAmount = giá × số lượng, deadline 48h', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'r', orderId: 'order', buyerId: 'buyer', sellerId: 'seller', status: 'REQUESTED' });
    const service = setup({ order: { findUnique: vi.fn().mockResolvedValue(order(1)) }, returnRequest: { create } });
    await service.create(dto(2), 'buyer');
    const data = create.mock.calls[0][0].data;
    expect(data.refundAmount.toNumber()).toBe(200000);
    expect(data.deadline.getTime() - Date.now()).toBeGreaterThan(47 * 60 * 60 * 1000);
  });

  it('đơn có voucher → hoàn theo tỷ lệ đã trả, không vượt tổng thanh toán', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'r', orderId: 'order', buyerId: 'buyer', sellerId: 'seller', status: 'REQUESTED' });
    const service = setup({ order: { findUnique: vi.fn().mockResolvedValue(order(1, 'DELIVERED', 50000)) }, returnRequest: { create } });
    await service.create(dto(1), 'buyer');
    expect(create.mock.calls[0][0].data.refundAmount.toNumber()).toBe(75000); // 100.000 × (1 − 50.000/200.000)
  });
});

describe('ReturnService.updateStatus', () => {
  const prisma = (status: string) => ({
    returnRequest: { findMany: vi.fn().mockResolvedValue([]), findUnique: vi.fn().mockResolvedValue({ id: 'r', orderId: 'order', buyerId: 'buyer', sellerId: 'seller', status }) },
  });

  it('buyer chấp nhận thay seller → 403', async () => {
    await expect(setup(prisma('REQUESTED')).updateStatus('r', { status: 'APPROVED' }, user('buyer'))).rejects.toThrow(/Forbidden/);
  });

  it('bước không hợp lệ → 400', async () => {
    await expect(setup(prisma('REQUESTED')).updateStatus('r', { status: 'REFUNDED' }, user('seller'))).rejects.toThrow(/Không thể chuyển/);
  });

  it('từ chối thiếu lý do → 400', async () => {
    await expect(setup(prisma('REQUESTED')).updateStatus('r', { status: 'REJECTED' }, user('seller'))).rejects.toThrow(/lý do/);
  });
});
