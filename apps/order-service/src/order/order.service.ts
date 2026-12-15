import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { callService, type JwtPayload, shippingFee, ORDER_CREATED, ORDER_STATUS_CHANGED, type OrderStatusChangedEvent } from '@ecommerce/shared';
import { OrderStatus } from '../generated/prisma/enums.js';
import { CreateOrderDto, ListOrdersQuery, UpdateOrderStatusDto } from './dto/order.dto.js';
import { VoucherService, voucherDiscount } from '../voucher/voucher.service.js';
import { EventsService } from '../events/events.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductClient } from '../product/product.client.js';
import { CheckoutUseCase, groupCheckoutItems, type CheckoutInput, type CheckoutItem } from './checkout.use-case.js';

type ReservedProduct = Awaited<ReturnType<ProductClient['reserve']>>[number];

// Trạng thái tiếp theo hợp lệ
const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly products: ProductClient,
    private readonly events: EventsService,
    private readonly config: ConfigService,
    private readonly vouchers: VoucherService,
  ) {}

  // Nest service chỉ nối các adapter; thứ tự và bù trừ checkout nằm ở use case thuần TypeScript.
  async create(buyerId: string, { addressId, buyNow, vouchers = [], paymentMethod }: CreateOrderDto, authorization?: string, idempotencyKey?: string) {
    if (new Set(vouchers.map((voucher) => voucher.code)).size !== vouchers.length) throw new BadRequestException('Mỗi mã voucher chỉ dùng cho một shop trong một lần đặt hàng');
    const input: CheckoutInput = { buyerId, addressId, buyNow, vouchers, paymentMethod, authorization, idempotencyKey };
    const checkout = new CheckoutUseCase({
      address: { get: (value) => this.checkoutAddress(value) },
      attempts: {
        begin: (value) => this.beginCheckoutAttempt(value),
        expire: (id) => this.expireCheckoutAttempt(id),
      },
      cart: { selected: (value) => this.checkoutItems(value) },
      inventory: {
        reserve: (items, id) => this.products.reserve(items, id),
        release: (id) => this.products.releaseReservation(id),
        confirm: (id) => this.products.confirmReservation(id),
      },
      orders: {
        replay: (buyer, ids) => this.replayCheckout(buyer, ids),
        commit: (value, id, items, reserved, address) => this.commitCheckout(value, id, items, reserved, address),
      },
      errors: {
        emptyCart: () => new BadRequestException('No cart items selected'),
        recovery: (action, id, error) => this.logger.error(`${action} reservation ${id}: ${(error as Error).message}`),
      },
    });
    return checkout.execute(input);
  }

  private async checkoutAddress({ authorization, addressId }: CheckoutInput) {
    if (!authorization) throw new BadRequestException('Address is required');
    const response = await callService(`${this.config.get<string>('AUTH_SERVICE_URL', 'http://localhost:3001')}/auth/addresses/${addressId}`, {
      service: 'auth', timeoutMs: 3_000, retries: 1, logger: this.logger, headers: { authorization },
    }).catch(() => { throw new ServiceUnavailableException('Address service unavailable'); });
    if (response.status === 404) throw new BadRequestException('Address is unavailable');
    if (!response.ok) throw new ServiceUnavailableException('Address service error');
    const address = await response.json() as { recipient: string; phone: string; province: string; district: string; ward: string; street: string };
    return { recipient: address.recipient, phone: address.phone, address: [address.street, address.ward, address.district, address.province].join(', ') };
  }

  private async beginCheckoutAttempt({ buyerId, idempotencyKey, addressId, buyNow, vouchers, paymentMethod }: CheckoutInput) {
    if (idempotencyKey && !/^[a-f0-9-]{36}$/i.test(idempotencyKey)) throw new BadRequestException('Invalid idempotency key');
    const key = idempotencyKey ?? randomUUID();
    const requestHash = createHash('sha256').update(JSON.stringify({ addressId, buyNow, vouchers, ...(paymentMethod && paymentMethod !== 'COD' && { paymentMethod }) })).digest('hex');
    let created = true;
    const attempt = await this.prisma.checkoutAttempt.create({ data: { buyerId, key, requestHash, orderIds: [], expiresAt: new Date(Date.now() + 15 * 60_000) } }).catch(async (error: unknown) => {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error;
      created = false;
      return this.prisma.checkoutAttempt.findUniqueOrThrow({ where: { buyerId_key: { buyerId, key } } });
    });
    if (attempt.requestHash !== requestHash) throw new ConflictException('Idempotency key reused with different request');
    if (attempt.status === 'COMMITTED') return { id: attempt.id, replay: true, orderIds: attempt.orderIds };
    if (attempt.status !== 'PENDING' || attempt.expiresAt <= new Date()) throw new ConflictException('Checkout attempt expired; start a new checkout');
    if (!created) throw new ConflictException('Checkout is still processing; retry shortly');
    return { id: attempt.id, replay: false, orderIds: [] };
  }

  private async expireCheckoutAttempt(id: string) {
    await this.prisma.checkoutAttempt.updateMany({ where: { id, status: 'PENDING' }, data: { status: 'EXPIRED' } });
  }

  private checkoutItems({ buyerId, buyNow }: CheckoutInput): Promise<CheckoutItem[]> {
    if (buyNow) return Promise.resolve([{ id: '', productId: buyNow.productId, variantId: buyNow.variantId ?? '', quantity: buyNow.quantity }]);
    return this.prisma.cartItem.findMany({ where: { cart: { userId: buyerId }, selected: true }, select: { id: true, productId: true, variantId: true, quantity: true } });
  }

  private async replayCheckout(buyerId: string, ids: string[]) {
    const existing = await this.prisma.order.findMany({ where: { id: { in: ids }, buyerId }, include: { items: true } });
    return ids.map((id) => existing.find((order) => order.id === id)!);
  }

  private async commitCheckout(input: CheckoutInput, attemptId: string, cartItems: CheckoutItem[], reserved: ReservedProduct[], snapshot: { recipient: string; phone: string; address: string }) {
    const bySeller = groupCheckoutItems(cartItems, reserved);
    return this.prisma.$transaction(async (tx) => {
      const { count: active } = await tx.checkoutAttempt.updateMany({ where: { id: attemptId, status: 'PENDING', expiresAt: { gt: new Date() } }, data: { status: 'COMMITTED' } });
      if (!active) throw new ConflictException('Checkout attempt expired');
      if (!input.buyNow) {
        const { count } = await tx.cartItem.deleteMany({ where: { id: { in: cartItems.map((item) => item.id) } } });
        if (count !== cartItems.length) throw new ConflictException('Cart changed, please retry');
      }
      const created = [];
      for (const [sellerId, items] of bySeller) {
        const subtotal = items.reduce((sum, item) => sum.add(new Prisma.Decimal(item.price).mul(item.quantity)), new Prisma.Decimal(0));
        const fee = shippingFee(subtotal.toNumber());
        const code = input.vouchers.find((voucher) => voucher.sellerId === sellerId)?.code;
        const voucher = code ? await this.vouchers.apply(tx, code, input.buyerId, sellerId, subtotal.toNumber()) : null;
        const { discount, shippingDiscount } = voucher ? voucherDiscount(voucher, subtotal.toNumber(), fee) : { discount: 0, shippingDiscount: 0 };
        if (voucher && !discount && !shippingDiscount) throw new BadRequestException(`${voucher.code}: Voucher không giảm được cho đơn này`);
        const order = await tx.order.create({
          data: {
            buyerId: input.buyerId, sellerId, subtotal, shippingFee: fee, discount, shippingDiscount, voucherCode: voucher?.code,
            total: subtotal.add(fee).sub(discount).sub(shippingDiscount), paymentMethod: input.paymentMethod ?? 'COD', ...snapshot,
            items: { create: items }, history: { create: { status: 'PENDING', changedBy: input.buyerId } },
          },
          include: { items: true },
        });
        if (voucher) await this.vouchers.recordUsage(tx, voucher.id, input.buyerId, order.id, voucher.code);
        await this.events.enqueue(tx, ORDER_CREATED, order);
        created.push(order);
      }
      await tx.checkoutAttempt.update({ where: { id: attemptId }, data: { orderIds: created.map((order) => order.id) } });
      return created;
    });
  }

  // Thống kê theo sản phẩm (10.11): đã bán = SL trong đơn DELIVERED, điểm đánh giá; Product Service dùng khi resync
  async productStats() {
    const [sold, ratings] = await Promise.all([
      this.prisma.orderItem.groupBy({ by: ['productId'], where: { order: { status: 'DELIVERED' } }, _sum: { quantity: true } }),
      this.prisma.review.groupBy({ by: ['productId'], _sum: { rating: true }, _count: true }),
    ]);
    const stats = new Map<string, { productId: string; soldCount: number; ratingSum: number; ratingCount: number }>();
    const entry = (productId: string) => stats.get(productId) ?? stats.set(productId, { productId, soldCount: 0, ratingSum: 0, ratingCount: 0 }).get(productId)!;
    for (const row of sold) entry(row.productId).soldCount = row._sum.quantity ?? 0;
    for (const row of ratings) Object.assign(entry(row.productId), { ratingSum: row._sum.rating ?? 0, ratingCount: row._count });
    return [...stats.values()];
  }

  async reconcileAttempt(id: string) {
    const attempt = await this.prisma.checkoutAttempt.findUnique({ where: { id } });
    if (!attempt) throw new NotFoundException('Checkout attempt not found');
    if (attempt.status === 'PENDING' && attempt.expiresAt <= new Date()) {
      await this.prisma.checkoutAttempt.updateMany({ where: { id, status: 'PENDING', expiresAt: { lte: new Date() } }, data: { status: 'EXPIRED' } });
      return { status: (await this.prisma.checkoutAttempt.findUniqueOrThrow({ where: { id } })).status };
    }
    return { status: attempt.status };
  }

  // where: { buyerId } hoặc { sellerId }, mới nhất trước
  async list(where: Prisma.OrderWhereInput, { page, limit, status }: ListOrdersQuery) {
    where = { ...where, status };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  // Chỉ buyer / seller của đơn hoặc ADMIN
  async findOne(id: string, user: JwtPayload) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: { include: { review: true } }, history: { orderBy: { createdAt: 'asc' } }, returnRequest: { select: { id: true, status: true } } } });
    if (!order) throw new NotFoundException('Order not found');
    if (user.role !== 'ADMIN' && ![order.buyerId, order.sellerId].includes(user.sub)) throw new ForbiddenException();
    return order;
  }

  // ADMIN / seller chủ đơn: đổi theo NEXT_STATUS; buyer chủ đơn: chỉ huỷ khi PENDING
  // SHIPPING: bắt buộc đơn vị vận chuyển + mã vận đơn; DELIVERED → PAID, CANCELLED → CANCELLED (đã trả online → REFUNDED)
  async updateStatus(id: string, { status, carrier, trackingCode, estimatedDelivery }: UpdateOrderStatusDto, user: JwtPayload) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');

    const isManager = user.role === 'ADMIN' || order.sellerId === user.sub;
    const isBuyerCancel = order.buyerId === user.sub && order.status === 'PENDING' && status === 'CANCELLED';
    if (!isManager && !isBuyerCancel) throw new ForbiddenException();
    // Lần huỷ trước hoàn kho lỗi (stockReleasePending) → cho gọi lại để retry
    const retryingRelease = status === 'CANCELLED' && order.stockReleasePending;
    if (!retryingRelease && !NEXT_STATUS[order.status].includes(status)) throw new BadRequestException(`Cannot change ${order.status} → ${status}`);

    // Đơn online: seller chỉ xác nhận khi buyer đã thanh toán
    if (status === 'CONFIRMED' && order.paymentMethod !== 'COD' && order.paymentStatus !== 'PAID')
      throw new BadRequestException('Đơn chưa thanh toán online');
    if (status === 'SHIPPING' && (!carrier?.trim() || !trackingCode?.trim()))
      throw new BadRequestException('Carrier and tracking code are required');

    const data: Prisma.OrderUpdateManyMutationInput = {
      status,
      ...(status === 'SHIPPING' && { carrier: carrier!.trim(), trackingCode: trackingCode!.trim(), estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : null }),
      ...(status === 'DELIVERED' && { paymentStatus: 'PAID' }),
      // Huỷ đơn đã trả online → REFUNDED (ghi nhận hoàn tiền, sandbox không hoàn thật)
      ...(status === 'CANCELLED' && { paymentStatus: order.paymentStatus === 'PAID' ? 'REFUNDED' : 'CANCELLED' }),
    };
    // Huỷ: đánh dấu stockReleasePending → hoàn kho (idempotent theo cancel:<id>) → mới ghi CANCELLED; Product lỗi → 503, gọi lại sẽ retry
    const cancelling = status === 'CANCELLED';
    if (cancelling && !retryingRelease) {
      const { count } = await this.prisma.order.updateMany({ where: { id, status: order.status, stockReleasePending: false }, data: { stockReleasePending: true } });
      if (!count) throw new ConflictException('Order status changed, please retry');
    }
    if (cancelling) await this.products.release(order.items.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId ?? undefined, quantity })), `cancel:${id}`);

    // Chỉ cập nhật nếu status chưa bị request khác đổi
    const count = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: { id, status: order.status, stockReleasePending: cancelling }, data: { ...data, stockReleasePending: false } });
      if (count) await tx.orderStatusHistory.create({ data: { orderId: id, status, changedBy: user.sub } });
      if (count && status === 'CANCELLED') await this.vouchers.releaseForOrder(tx, id);
      if (count) await this.events.enqueue(tx, ORDER_STATUS_CHANGED, {
        orderId: id, buyerId: order.buyerId, sellerId: order.sellerId,
        from: order.status, to: status, changedBy: user.sub,
        items: order.items.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId ?? undefined, quantity })),
        ...(status === 'SHIPPING' && { shipping: { carrier: carrier!.trim(), trackingCode: trackingCode!.trim(), estimatedDelivery: estimatedDelivery ?? null } }),
      } satisfies OrderStatusChangedEvent);
      return count;
    });
    if (!count) {
      if (cancelling) return this.findOne(id, user); // request retry khác đã ghi CANCELLED
      throw new ConflictException('Order status changed, please retry');
    }

    return this.findOne(id, user);
  }
}
