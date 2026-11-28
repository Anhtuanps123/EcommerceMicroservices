import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { type JwtPayload, shippingFee, ORDER_CREATED, ORDER_STATUS_CHANGED, type OrderStatusChangedEvent } from '@ecommerce/shared';
import { OrderStatus } from '../generated/prisma/enums.js';
import { CreateOrderDto, ListOrdersQuery, UpdateOrderStatusDto } from './dto/order.dto.js';
import { VoucherService, voucherDiscount } from '../voucher/voucher.service.js';
import { EventsService } from '../events/events.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductClient } from '../product/product.client.js';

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

  // Checkout: item đã tick trong giỏ (hoặc 1 item Mua ngay) → reserve stock → tách Order theo seller → xoá item đã đặt khỏi giỏ; lỗi sau reserve → release
  async create(buyerId: string, { addressId, buyNow, vouchers = [] }: CreateOrderDto, authorization?: string) {
    if (!authorization) throw new BadRequestException('Address is required');
    const response = await fetch(`${this.config.get<string>('AUTH_SERVICE_URL', 'http://localhost:3001')}/auth/addresses/${addressId}`, {
      headers: { authorization },
    }).catch(() => { throw new ServiceUnavailableException('Address service unavailable'); });
    if (response.status === 404) throw new BadRequestException('Address is unavailable');
    if (!response.ok) throw new ServiceUnavailableException('Address service error');
    const address = await response.json() as { recipient: string; phone: string; province: string; district: string; ward: string; street: string };
    const snapshot = { recipient: address.recipient, phone: address.phone, address: [address.street, address.ward, address.district, address.province].join(', ') };
    const cartItems = buyNow
      ? [{ id: '', productId: buyNow.productId, variantId: buyNow.variantId ?? '', quantity: buyNow.quantity }]
      : await this.prisma.cartItem.findMany({
          where: { cart: { userId: buyerId }, selected: true },
          select: { id: true, productId: true, variantId: true, quantity: true },
        });
    if (!cartItems.length) throw new BadRequestException('No cart items selected');

    const stockItems = cartItems.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId || undefined, quantity }));
    // Reserve trả theo đúng thứ tự items
    const reserved = await this.products.reserve(stockItems);
    const reservationId = randomUUID();

    type Item = { productId: string; variantId?: string; variantLabel?: string; sku?: string; name: string; price: string; quantity: number };
    let orders;
    try {
      const bySeller = new Map<string, Item[]>();
      cartItems.forEach(({ productId, quantity }, i) => {
        const { sellerId, name, price, variantId, variantLabel, sku } = reserved[i];
        bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), { productId, variantId, variantLabel, sku, name, price, quantity }]);
      });

      orders = await this.prisma.$transaction(async (tx) => {
        // Chặn checkout trùng: giỏ đã bị request khác xoá → huỷ (Mua ngay không đụng giỏ)
        if (!buyNow) {
          const { count } = await tx.cartItem.deleteMany({ where: { id: { in: cartItems.map((i) => i.id) } } });
          if (count !== cartItems.length) throw new ConflictException('Cart changed, please retry');
        }

        const created = [];
        for (const [sellerId, items] of bySeller) {
          // Lưu phí ship / giảm giá / tổng cuối lúc đặt (không đổi khi quy tắc phí, voucher đổi)
          const subtotal = items.reduce((sum, i) => sum.add(new Prisma.Decimal(i.price).mul(i.quantity)), new Prisma.Decimal(0));
          const fee = shippingFee(subtotal.toNumber());
          // Voucher: kiểm điều kiện + trừ lượt trong cùng transaction → checkout đồng thời không vượt lượt
          const code = vouchers.find((v) => v.sellerId === sellerId)?.code;
          const voucher = code ? await this.vouchers.apply(tx, code, buyerId, sellerId, subtotal.toNumber()) : null;
          const { discount, shippingDiscount } = voucher ? voucherDiscount(voucher, subtotal.toNumber(), fee) : { discount: 0, shippingDiscount: 0 };
          // Voucher không giảm được gì (vd FREESHIP khi đơn đã miễn ship) → không trừ lượt của khách
          if (voucher && !discount && !shippingDiscount) throw new BadRequestException(`${voucher.code}: Voucher không giảm được cho đơn này`);
          const order = await tx.order.create({
            data: {
              buyerId, sellerId, subtotal, shippingFee: fee, discount, shippingDiscount, voucherCode: voucher?.code,
              total: subtotal.add(fee).sub(discount).sub(shippingDiscount), ...snapshot,
              items: { create: items },
              history: { create: { status: 'PENDING', changedBy: buyerId } },
            },
            include: { items: true },
          });
          if (voucher) await this.vouchers.recordUsage(tx, voucher.id, buyerId, order.id, voucher.code);
          created.push(order);
        }
        return created;
      });
    } catch (e) {
      // Hoàn kho lỗi vẫn trả lỗi gốc cho client; operationId trong log để hoàn tay / retry (idempotent)
      await this.products.release(stockItems, `checkout:${reservationId}`).catch((err: Error) =>
        this.logger.error(`Release stock failed checkout:${reservationId} ${JSON.stringify(stockItems)}: ${err.message}`),
      );
      throw e;
    }

    for (const order of orders) this.events.publish(ORDER_CREATED, order);
    return orders;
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
  // SHIPPING: bắt buộc đơn vị vận chuyển + mã vận đơn; COD: DELIVERED → PAID, CANCELLED → CANCELLED
  async updateStatus(id: string, { status, carrier, trackingCode, estimatedDelivery }: UpdateOrderStatusDto, user: JwtPayload) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');

    const isManager = user.role === 'ADMIN' || order.sellerId === user.sub;
    const isBuyerCancel = order.buyerId === user.sub && order.status === 'PENDING' && status === 'CANCELLED';
    if (!isManager && !isBuyerCancel) throw new ForbiddenException();
    // Lần huỷ trước hoàn kho lỗi (stockReleasePending) → cho gọi lại để retry
    const retryingRelease = status === 'CANCELLED' && order.stockReleasePending;
    if (!retryingRelease && !NEXT_STATUS[order.status].includes(status)) throw new BadRequestException(`Cannot change ${order.status} → ${status}`);

    if (status === 'SHIPPING' && (!carrier?.trim() || !trackingCode?.trim()))
      throw new BadRequestException('Carrier and tracking code are required');

    const data: Prisma.OrderUpdateManyMutationInput = {
      status,
      ...(status === 'SHIPPING' && { carrier: carrier!.trim(), trackingCode: trackingCode!.trim(), estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : null }),
      ...(status === 'DELIVERED' && { paymentStatus: 'PAID' }),
      ...(status === 'CANCELLED' && { paymentStatus: 'CANCELLED' }),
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
      return count;
    });
    if (!count) {
      if (cancelling) return this.findOne(id, user); // request retry khác đã ghi CANCELLED
      throw new ConflictException('Order status changed, please retry');
    }

    this.events.publish(ORDER_STATUS_CHANGED, {
      orderId: id,
      buyerId: order.buyerId,
      sellerId: order.sellerId,
      from: order.status,
      to: status,
      changedBy: user.sub,
      items: order.items.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId ?? undefined, quantity })),
      ...(status === 'SHIPPING' && { shipping: { carrier: carrier!.trim(), trackingCode: trackingCode!.trim(), estimatedDelivery: estimatedDelivery ?? null } }),
    } satisfies OrderStatusChangedEvent);
    return this.findOne(id, user);
  }
}
