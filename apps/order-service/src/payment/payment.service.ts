import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { ORDER_PAID, PAYMENT_TIMEOUT_MINUTES, type OrderPaidEvent } from '@ecommerce/shared';
import { Prisma } from '../generated/prisma/client.js';
import type { Payment } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from '../events/events.service.js';
import { OrderService } from '../order/order.service.js';
import { CreatePaymentDto } from './dto/payment.dto.js';
import { type GatewayResult, type MomoConfig, type VnpayConfig, momoCreate, momoQuery, momoVerify, vnpayPayUrl, vnpayQuery, vnpayVerify } from './gateways.js';

const TIMEOUT_MS = PAYMENT_TIMEOUT_MINUTES * 60_000;
const SYSTEM = { sub: 'SYSTEM', email: '', role: 'ADMIN' as const, sessionVersion: 0 };

export type Gateway = 'vnpay' | 'momo';

@Injectable()
export class PaymentService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PaymentService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsService,
    private readonly config: ConfigService,
    private readonly orders: OrderService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.sweep(), 60_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  // Tạo giao dịch cho các đơn online chưa trả (lần đầu / thanh toán lại) → payUrl để chuyển sang cổng
  async create(buyerId: string, { orderIds, method }: CreatePaymentDto, ip: string) {
    const ids = [...new Set(orderIds)];
    const orders = await this.prisma.order.findMany({ where: { id: { in: ids }, buyerId } });
    if (orders.length !== ids.length) throw new NotFoundException('Order not found');
    if (orders.some((order) => order.status !== 'PENDING' || order.paymentStatus !== 'UNPAID' || order.paymentMethod === 'COD' || order.stockReleasePending))
      throw new BadRequestException('Đơn không ở trạng thái chờ thanh toán online');
    const expiresAt = new Date(Math.min(...orders.map((order) => order.createdAt.getTime())) + TIMEOUT_MS);
    if (expiresAt <= new Date()) throw new BadRequestException('Đơn đã quá hạn thanh toán');
    const amount = orders.reduce((sum, order) => sum.add(order.total), new Prisma.Decimal(0));
    const gateway = method === 'VNPAY' ? this.vnpay() : this.momo(); // chưa cấu hình → 400 trước khi ghi gì

    const payment = await this.prisma.$transaction(async (tx) => {
      await tx.order.updateMany({ where: { id: { in: ids } }, data: { paymentMethod: method } });
      return tx.payment.create({ data: { buyerId, method, orderIds: ids, amount, txnRef: randomUUID().replaceAll('-', '') } });
    });
    const info = `Thanh toan ${ids.length} don MarketHub ${payment.txnRef.slice(0, 8)}`;
    try {
      const payUrl = method === 'VNPAY'
        ? vnpayPayUrl(gateway as VnpayConfig, { txnRef: payment.txnRef, amount: amount.toNumber(), info, returnUrl: `${this.frontendUrl}/checkout/payment-result/vnpay`, ip, createdAt: payment.createdAt, expiresAt })
        : await momoCreate(gateway as MomoConfig, { txnRef: payment.txnRef, amount: amount.toNumber(), info, redirectUrl: `${this.frontendUrl}/checkout/payment-result/momo`, ipnUrl: `${this.publicApiUrl}/payments/momo/ipn` });
      await this.prisma.payment.update({ where: { id: payment.id }, data: { payUrl } });
      return { id: payment.id, method, amount: amount.toString(), status: payment.status, payUrl };
    } catch (error) {
      await this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', result: { error: (error as Error).message } } });
      this.logger.error(`Create ${method} payment ${payment.id}: ${(error as Error).message}`);
      throw new ServiceUnavailableException('Cổng thanh toán đang lỗi, vui lòng thử lại');
    }
  }

  // Buyer xem kết quả; còn PENDING → hỏi cổng (trường hợp không nhận được IPN, vd chạy local)
  async findOne(id: string, buyerId: string) {
    let payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.buyerId !== buyerId) throw new ForbiddenException();
    if (payment.status === 'PENDING') payment = await this.sync(payment);
    return this.view(payment);
  }

  // Return URL: trình duyệt quay về web kèm tham số đã ký → kiểm chữ ký rồi ghi nhận như IPN
  async handleReturn(gateway: Gateway, params: Record<string, string>) {
    const result = this.verify(gateway, params);
    if (!result) throw new BadRequestException('Chữ ký không hợp lệ');
    const outcome = await this.apply(result, params);
    if (outcome === 'NOT_FOUND') throw new NotFoundException('Payment not found');
    if (outcome === 'AMOUNT_MISMATCH') throw new BadRequestException('Số tiền không khớp');
    return this.view(outcome);
  }

  // VNPay IPN: trả RspCode theo tài liệu VNPay
  async vnpayIpn(params: Record<string, string>) {
    const result = this.verify('vnpay', params);
    if (!result) return { RspCode: '97', Message: 'Invalid signature' };
    const before = await this.prisma.payment.findUnique({ where: { txnRef: result.txnRef } });
    const outcome = await this.apply(result, params);
    if (outcome === 'NOT_FOUND') return { RspCode: '01', Message: 'Order not found' };
    if (outcome === 'AMOUNT_MISMATCH') return { RspCode: '04', Message: 'Invalid amount' };
    if (before && before.status !== 'PENDING') return { RspCode: '02', Message: 'Order already confirmed' };
    return { RspCode: '00', Message: 'Confirm Success' };
  }

  // MoMo IPN: luôn 204, sai chữ ký thì bỏ qua (log)
  async momoIpn(params: Record<string, string | number>) {
    const result = this.verify('momo', params);
    if (!result) return this.logger.warn(`MoMo IPN sai chữ ký orderId=${params.orderId}`);
    await this.apply(result, params);
  }

  private verify(gateway: Gateway, params: Record<string, string | number>) {
    return gateway === 'vnpay' ? vnpayVerify(this.vnpay(), params as Record<string, string>) : momoVerify(this.momo(), params);
  }

  // Ghi nhận kết quả, idempotent: kết quả lặp / đến muộn không ghi 2 lần; trả xong mà đơn đã huỷ → REFUND_REQUIRED
  async apply(result: GatewayResult, raw: object): Promise<Payment | 'NOT_FOUND' | 'AMOUNT_MISMATCH'> {
    const payment = await this.prisma.payment.findUnique({ where: { txnRef: result.txnRef } });
    if (!payment) return 'NOT_FOUND';
    if (result.status === 'PAID' && result.amount !== payment.amount.toNumber()) {
      this.logger.error(`Payment ${payment.id} sai số tiền: ${result.amount} ≠ ${payment.amount.toString()}`);
      return 'AMOUNT_MISMATCH';
    }
    if (result.status === 'PENDING') return payment;
    const data = { result: raw as Prisma.InputJsonValue, providerTxn: result.providerTxn };

    if (result.status === 'FAILED') {
      await this.prisma.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { ...data, status: 'FAILED' } });
      return this.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
    }

    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.payment.updateMany({ where: { id: payment.id, status: { in: ['PENDING', 'FAILED'] } }, data: { ...data, status: 'PAID', paidAt: new Date() } });
      if (!count) return;
      const payable = { status: 'PENDING' as const, paymentStatus: 'UNPAID' as const, stockReleasePending: false };
      const orders = await tx.order.findMany({ where: { id: { in: payment.orderIds }, ...payable } });
      await tx.order.updateMany({ where: { id: { in: orders.map((order) => order.id) }, ...payable }, data: { paymentStatus: 'PAID', paymentMethod: payment.method } });
      for (const order of orders)
        await this.events.enqueue(tx, ORDER_PAID, { orderId: order.id, buyerId: order.buyerId, sellerId: order.sellerId, paymentId: payment.id, method: payment.method } satisfies OrderPaidEvent);
      if (orders.length < payment.orderIds.length) {
        await tx.payment.update({ where: { id: payment.id }, data: { status: 'REFUND_REQUIRED' } });
        this.logger.warn(`Payment ${payment.id} đã trả nhưng ${payment.orderIds.length - orders.length} đơn không còn chờ thanh toán → cần hoàn tiền`);
      }
    });
    return this.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
  }

  // Hỏi cổng trạng thái giao dịch; lỗi mạng / chưa cấu hình → giữ nguyên
  private async sync(payment: Payment) {
    try {
      const result = payment.method === 'VNPAY'
        ? await vnpayQuery(this.vnpay(), { txnRef: payment.txnRef, createdAt: payment.createdAt, ip: '127.0.0.1' })
        : await momoQuery(this.momo(), payment.txnRef);
      // Quá hạn mà cổng vẫn chưa có kết quả → coi như thất bại
      if (result.status === 'PENDING' && payment.createdAt.getTime() < Date.now() - 2 * TIMEOUT_MS) result.status = 'FAILED';
      const outcome = await this.apply({ ...result, txnRef: payment.txnRef }, { query: result.message ?? '' });
      return typeof outcome === 'string' ? payment : outcome;
    } catch (error) {
      this.logger.warn(`Sync payment ${payment.id}: ${(error as Error).message}`);
      return payment;
    }
  }

  // Worker 60s: hỏi cổng các giao dịch còn treo, rồi huỷ đơn online quá hạn chưa trả (hoàn kho qua luồng huỷ thường)
  private async sweep() {
    if (this.running) return;
    this.running = true;
    try {
      const pending = await this.prisma.payment.findMany({ where: { status: 'PENDING', createdAt: { lt: new Date(Date.now() - 2 * 60_000) } }, orderBy: { createdAt: 'asc' }, take: 20 });
      for (const payment of pending) await this.sync(payment);
      const overdue = await this.prisma.order.findMany({
        where: { status: 'PENDING', paymentStatus: 'UNPAID', paymentMethod: { not: 'COD' }, createdAt: { lt: new Date(Date.now() - TIMEOUT_MS) } },
        select: { id: true }, take: 50,
      });
      for (const { id } of overdue)
        await this.orders.updateStatus(id, { status: 'CANCELLED' }, SYSTEM)
          .then(() => this.logger.log(`Huỷ đơn ${id}: quá hạn thanh toán`))
          .catch((error: Error) => this.logger.warn(`Huỷ đơn quá hạn ${id}: ${error.message}`));
    } catch (error) {
      this.logger.error(`Payment sweep failed: ${(error as Error).message}`);
    } finally {
      this.running = false;
    }
  }

  private view(payment: Payment) {
    return { id: payment.id, method: payment.method, status: payment.status, amount: payment.amount.toString(), orderIds: payment.orderIds, paidAt: payment.paidAt, createdAt: payment.createdAt };
  }

  private get frontendUrl() {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:3005');
  }

  private get publicApiUrl() {
    return this.config.get<string>('PUBLIC_API_URL', 'http://localhost:3000');
  }

  private vnpay(): VnpayConfig {
    const tmnCode = this.config.get<string>('VNPAY_TMN_CODE');
    const hashSecret = this.config.get<string>('VNPAY_HASH_SECRET');
    if (!tmnCode || !hashSecret) throw new BadRequestException('VNPay chưa được cấu hình');
    return {
      tmnCode, hashSecret,
      payUrl: this.config.get('VNPAY_URL', 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'),
      apiUrl: this.config.get('VNPAY_API_URL', 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction'),
    };
  }

  private momo(): MomoConfig {
    const [partnerCode, accessKey, secretKey] = ['MOMO_PARTNER_CODE', 'MOMO_ACCESS_KEY', 'MOMO_SECRET_KEY'].map((key) => this.config.get<string>(key));
    if (!partnerCode || !accessKey || !secretKey) throw new BadRequestException('MoMo chưa được cấu hình');
    return { partnerCode, accessKey, secretKey, endpoint: this.config.get('MOMO_ENDPOINT', 'https://test-payment.momo.vn') };
  }
}
