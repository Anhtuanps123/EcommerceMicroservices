import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { type Carrier, type JwtPayload, ORDER_CREATED, ORDER_STATUS_CHANGED, type OrderStatusChangedEvent } from '@ecommerce/shared';
import { OrderStatus } from '../generated/prisma/enums.js';
import { CreateOrderDto, ListOrdersQuery, UpdateOrderStatusDto } from './dto/order.dto.js';
import { EventsService } from '../events/events.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductClient } from '../product/product.client.js';
import { priceOrder } from './pricing.js';
import { randomUUID } from 'node:crypto';

// Trạng thái tiếp theo hợp lệ
const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const ESTIMATED_DAYS = 5;
const DETAIL = { items: true, history: { orderBy: { createdAt: 'desc' } } } satisfies Prisma.OrderInclude;

function groupBySeller<T extends { sellerId: string }>(items: T[]) {
  const bySeller = new Map<string, Omit<T, 'sellerId'>[]>();
  for (const { sellerId, ...item } of items) bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), item]);
  return bySeller;
}

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly products: ProductClient,
    private readonly events: EventsService,
  ) {}

  // Checkout preview: giá/tồn kho hiện tại, tiền do server tính (không reserve, không ghi DB)
  async preview(buyerId: string) {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { cart: { userId: buyerId } },
      orderBy: { createdAt: 'asc' },
      select: { productId: true, quantity: true },
    });
    const products = await Promise.all(cartItems.map((item) => this.products.findOne(item.productId)));

    const unavailable: { productId: string; reason: 'NOT_FOUND' | 'OUT_OF_STOCK' | 'NOT_ENOUGH' }[] = [];
    const available: { productId: string; quantity: number; name: string; price: string; imageUrl: string | null; sellerId: string }[] = [];
    cartItems.forEach(({ productId, quantity }, i) => {
      const product = products[i];
      const reason = !product ? 'NOT_FOUND' : !product.stock ? 'OUT_OF_STOCK' : product.stock < quantity ? 'NOT_ENOUGH' : null;
      if (reason) unavailable.push({ productId, reason });
      else available.push({ productId, quantity, name: product!.name, price: product!.price, imageUrl: product!.imageUrl, sellerId: product!.sellerId });
    });

    const groups = [...groupBySeller(available)].map(([sellerId, items]) => ({ sellerId, items, ...priceOrder(items) }));
    const sum = (key: 'subtotal' | 'shippingFee' | 'discountTotal' | 'total') =>
      groups.reduce((total, group) => total.add(group[key]), new Prisma.Decimal(0));
    return {
      groups,
      subtotal: sum('subtotal'),
      shippingFee: sum('shippingFee'),
      discountTotal: sum('discountTotal'),
      total: sum('total'),
      unavailable,
    };
  }

  // Checkout: reserve stock → tách Order theo seller (tính phí ship) → xoá giỏ; lỗi sau reserve → release
  async create(buyerId: string, { checkoutId, paymentMethod, shippingAddress: address }: CreateOrderDto) {
    if (paymentMethod !== 'COD') throw new BadRequestException('Payment method not supported yet');

    // Gửi lại cùng checkoutId (retry / bấm 2 lần) → trả đơn đã tạo
    const existing = await this.prisma.order.findMany({ where: { checkoutId, buyerId }, include: { items: true } });
    if (existing.length) return existing;

    const cartItems = await this.prisma.cartItem.findMany({
      where: { cart: { userId: buyerId } },
      select: { id: true, productId: true, quantity: true },
    });
    if (!cartItems.length) throw new BadRequestException('Cart is empty');

    const stockItems = cartItems.map(({ productId, quantity }) => ({ productId, quantity }));
    const reservationId = randomUUID();
    const products = new Map((await this.products.reserve(stockItems)).map((p) => [p.id, p]));
    const bySeller = groupBySeller(
      cartItems.map(({ productId, quantity }) => {
        const { sellerId, name, price } = products.get(productId)!;
        return { productId, quantity, name, price, sellerId };
      }),
    );

    const shipping = {
      shippingName: address.fullName,
      shippingPhone: address.phone,
      shippingAddress: [address.street, address.ward, address.district, address.province].join(', '),
    };
    let orders;
    try {
      orders = await this.prisma.$transaction(async (tx) => {
        // Chặn checkout trùng: giỏ đã bị request khác xoá → huỷ
        const { count } = await tx.cartItem.deleteMany({ where: { id: { in: cartItems.map((i) => i.id) } } });
        if (count !== cartItems.length) throw new ConflictException('Cart changed, please retry');

        const created = [];
        for (const [sellerId, items] of bySeller) {
          const { subtotal, shippingFee, discountTotal, total } = priceOrder(items);
          created.push(
            await tx.order.create({
              data: {
                buyerId,
                sellerId,
                checkoutId,
                paymentMethod,
                subtotal,
                shippingFee,
                discountTotal,
                total,
                ...shipping,
                items: { create: items },
                history: { create: { status: 'PENDING', changedBy: buyerId } },
              },
              include: { items: true },
            }),
          );
        }
        return created;
      });
    } catch (e) {
      await this.products.release(stockItems, `checkout:${reservationId}`);
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Checkout already placed');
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

  // Chỉ buyer / seller của đơn hoặc ADMIN; kèm lịch sử trạng thái (mới nhất trước)
  async findOne(id: string, user: JwtPayload) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: DETAIL });
    if (!order) throw new NotFoundException('Order not found');
    if (user.role !== 'ADMIN' && ![order.buyerId, order.sellerId].includes(user.sub)) throw new ForbiddenException();
    return order;
  }

  // ADMIN / seller chủ đơn: đổi theo NEXT_STATUS; buyer chủ đơn: chỉ huỷ khi PENDING
  async updateStatus(id: string, { status, shipping }: UpdateOrderStatusDto, user: JwtPayload) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');

    const isManager = user.role === 'ADMIN' || order.sellerId === user.sub;
    const isBuyerCancel = order.buyerId === user.sub && order.status === 'PENDING' && status === 'CANCELLED';
    if (!isManager && !isBuyerCancel) throw new ForbiddenException();
    const retryingRelease = status === 'CANCELLED' && order.stockReleasePending;
    if (!retryingRelease && !NEXT_STATUS[order.status].includes(status)) {
      throw new BadRequestException(`Cannot change ${order.status} → ${status}`);
    }

    if (status === 'CANCELLED') {
      if (!retryingRelease) {
        const { count } = await this.prisma.order.updateMany({
          where: { id, status: order.status, stockReleasePending: false },
          data: { stockReleasePending: true },
        });
        if (!count) throw new ConflictException('Order status changed, please retry');
      }
      await this.products.release(
        order.items.map(({ productId, quantity }) => ({ productId, quantity })),
        `cancel:${id}`,
      );
      const count = await this.changeStatus(order, { stockReleasePending: true }, { status: 'CANCELLED', stockReleasePending: false }, user.sub);
      if (count) this.publishStatus(order, 'CANCELLED', user.sub);
      return this.prisma.order.findUniqueOrThrow({ where: { id }, include: DETAIL });
    }

    // Vận chuyển / giao hàng / thanh toán COD theo trạng thái mới
    const now = new Date();
    const data: Prisma.OrderUpdateManyMutationInput & { status: OrderStatus } = { status };
    if (status === 'SHIPPING') {
      Object.assign(data, {
        carrier: shipping!.carrier,
        trackingCode: shipping!.trackingCode,
        estimatedDelivery: shipping!.estimatedDelivery
          ? new Date(shipping!.estimatedDelivery)
          : new Date(order.createdAt.getTime() + ESTIMATED_DAYS * 86_400_000),
        shippedAt: now,
      });
    }
    if (status === 'DELIVERED') Object.assign(data, { deliveredAt: now, ...(order.paymentMethod === 'COD' && { paymentStatus: 'PAID' }) });

    // Chỉ cập nhật nếu status chưa bị request khác đổi
    const count = await this.changeStatus(order, { stockReleasePending: false }, data, user.sub);
    if (!count) throw new ConflictException('Order status changed, please retry');

    const updated = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: DETAIL });
    this.publishStatus(order, status, user.sub, updated);
    return updated;
  }

  // updateMany có điều kiện status cũ + ghi lịch sử trong cùng transaction
  private changeStatus(
    order: { id: string; status: OrderStatus },
    where: Prisma.OrderWhereInput,
    data: Prisma.OrderUpdateManyMutationInput & { status: OrderStatus },
    changedBy: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: { id: order.id, status: order.status, ...where }, data });
      if (count) await tx.orderStatusHistory.create({ data: { orderId: order.id, status: data.status, changedBy } });
      return count;
    });
  }

  private publishStatus(
    order: { id: string; buyerId: string; sellerId: string; status: OrderStatus; items: { productId: string; quantity: number }[] },
    status: OrderStatus,
    changedBy: string,
    updated?: { carrier: string | null; trackingCode: string | null; estimatedDelivery: Date | null },
  ) {
    this.events.publish(ORDER_STATUS_CHANGED, {
      orderId: order.id,
      buyerId: order.buyerId,
      sellerId: order.sellerId,
      from: order.status,
      to: status,
      changedBy,
      items: order.items.map(({ productId, quantity }) => ({ productId, quantity })),
      ...(status === 'SHIPPING' &&
        updated?.carrier && {
          shipping: {
            carrier: updated.carrier as Carrier,
            trackingCode: updated.trackingCode!,
            estimatedDelivery: updated.estimatedDelivery!.toISOString(),
          },
        }),
    } satisfies OrderStatusChangedEvent);
  }
}
