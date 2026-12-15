import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { momoVerify, vnpayPayUrl, vnpayVerify, vnpDate } from './gateways.js';
import { PaymentService } from './payment.service.js';

const vnpay = { tmnCode: 'TESTCODE', hashSecret: 'SECRET', payUrl: 'https://sandbox.test/pay', apiUrl: '' };
const momo = { partnerCode: 'MOMO', accessKey: 'ACCESS', secretKey: 'SECRET', endpoint: '' };

// Ký lại tham số giống VNPay khi redirect về Return URL
function vnpayReturn(params: Record<string, string>) {
  const query = Object.keys(params).sort().map((key) => `${key}=${encodeURIComponent(params[key]).replace(/%20/g, '+')}`).join('&');
  return { ...params, vnp_SecureHash: createHmac('sha512', vnpay.hashSecret).update(query).digest('hex') };
}

describe('VNPay', () => {
  it('builds a signed pay URL in GMT+7', () => {
    const url = new URL(vnpayPayUrl(vnpay, { txnRef: 'abc', amount: 150000, info: 'Thanh toan don', returnUrl: 'http://web/r', ip: '1.2.3.4', createdAt: new Date('2026-12-13T01:00:00Z'), expiresAt: new Date('2026-12-13T01:15:00Z') }));
    expect(url.searchParams.get('vnp_Amount')).toBe('15000000');
    expect(url.searchParams.get('vnp_CreateDate')).toBe('20261213080000');
    expect(vnpayVerify(vnpay, Object.fromEntries(url.searchParams))).toMatchObject({ txnRef: 'abc', amount: 150000, status: 'FAILED' });
  });

  it('accepts a valid return and rejects tampered amount', () => {
    const params = vnpayReturn({ vnp_TxnRef: 'abc', vnp_Amount: '15000000', vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_TransactionNo: '123', vnp_OrderInfo: 'Thanh toan don' });
    expect(vnpayVerify(vnpay, params)).toMatchObject({ status: 'PAID', amount: 150000, providerTxn: '123' });
    expect(vnpayVerify(vnpay, { ...params, vnp_Amount: '100' })).toBeNull();
  });

  it('formats dates as yyyyMMddHHmmss', () => expect(vnpDate(new Date('2026-12-31T20:30:05Z'))).toBe('20270101033005'));
});

describe('MoMo', () => {
  const ipn = { partnerCode: 'MOMO', orderId: 'abc', requestId: 'abc', amount: 150000, orderInfo: 'x', orderType: 'momo_wallet', transId: 999, resultCode: 0, message: 'Thành công.', payType: 'qr', responseTime: 1, extraData: '' };
  const sign = (params: typeof ipn) => createHmac('sha256', momo.secretKey)
    .update(`accessKey=${momo.accessKey}&amount=${params.amount}&extraData=&message=${params.message}&orderId=abc&orderInfo=x&orderType=momo_wallet&partnerCode=MOMO&payType=qr&requestId=abc&responseTime=1&resultCode=${params.resultCode}&transId=999`).digest('hex');

  it('verifies IPN signature and maps result codes', () => {
    expect(momoVerify(momo, { ...ipn, signature: sign(ipn) })).toMatchObject({ status: 'PAID', amount: 150000, providerTxn: '999' });
    const cancelled = { ...ipn, resultCode: 1006, message: 'Huỷ' };
    expect(momoVerify(momo, { ...cancelled, signature: sign(cancelled) })).toMatchObject({ status: 'FAILED' });
    expect(momoVerify(momo, { ...ipn, amount: 1, signature: sign(ipn) })).toBeNull();
  });
});

describe('PaymentService.apply', () => {
  const payment = { id: 'pay', txnRef: 'abc', status: 'PENDING', amount: new Prisma.Decimal(150000), method: 'VNPAY', orderIds: ['o1', 'o2'] };
  function setup(orders: object[], current = payment) {
    const tx = {
      payment: { updateMany: vi.fn().mockResolvedValue({ count: current.status === 'PAID' ? 0 : 1 }), update: vi.fn() },
      order: { findMany: vi.fn().mockResolvedValue(orders), updateMany: vi.fn() },
    };
    const prisma = {
      payment: { findUnique: vi.fn().mockResolvedValue(current), findUniqueOrThrow: vi.fn().mockResolvedValue(current), updateMany: vi.fn() },
      $transaction: (fn: (client: typeof tx) => unknown) => fn(tx),
    };
    const events = { enqueue: vi.fn() };
    return { tx, events, service: new PaymentService(prisma as never, events as never, {} as never, {} as never) };
  }

  it('marks orders paid and publishes one event per order', async () => {
    const { tx, events, service } = setup([{ id: 'o1', buyerId: 'b', sellerId: 's1' }, { id: 'o2', buyerId: 'b', sellerId: 's2' }]);
    await service.apply({ txnRef: 'abc', amount: 150000, status: 'PAID' }, {});
    expect(tx.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { paymentStatus: 'PAID', paymentMethod: 'VNPAY' } }));
    expect(events.enqueue).toHaveBeenCalledTimes(2);
    expect(tx.payment.update).not.toHaveBeenCalled();
  });

  it('flags refund when an order was cancelled before the payment arrived', async () => {
    const { tx, service } = setup([{ id: 'o1', buyerId: 'b', sellerId: 's1' }]);
    await service.apply({ txnRef: 'abc', amount: 150000, status: 'PAID' }, {});
    expect(tx.payment.update).toHaveBeenCalledWith({ where: { id: 'pay' }, data: { status: 'REFUND_REQUIRED' } });
  });

  it('ignores duplicate callbacks and rejects wrong amount', async () => {
    const { tx, events, service } = setup([], { ...payment, status: 'PAID' });
    await service.apply({ txnRef: 'abc', amount: 150000, status: 'PAID' }, {});
    expect(tx.order.findMany).not.toHaveBeenCalled();
    expect(events.enqueue).not.toHaveBeenCalled();
    expect(await service.apply({ txnRef: 'abc', amount: 1, status: 'PAID' }, {})).toBe('AMOUNT_MISMATCH');
  });
});
