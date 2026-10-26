import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { type JwtPayload, ORDER_CREATED, ORDER_STATUS_CHANGED, type OrderStatusChangedEvent } from '@ecommerce/shared';
import { OrderStatus } from '../generated/prisma/enums.js';
import { ListOrdersQuery } from './dto/order.dto.js';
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly products: ProductClient,
    private readonly events: EventsService,
  ) {}

  // Checkout: reserve stock → tách Order theo seller → xoá giỏ; lỗi sau reserve → release
  async create(buyerId: string) {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { cart: { userId: buyerId } },
      select: { id: true, productId: true, quantity: true },
    });
    if (!cartItems.length) throw new BadRequestException('Cart is empty');

    const stockItems = cartItems.map(({ productId, quantity }) => ({ productId, quantity }));
    const products = new Map((await this.products.reserve(stockItems)).map((p) => [p.id, p]));

    const bySeller = new Map<string, { productId: string; name: string; price: string; quantity: number }[]>();
    for (const { productId, quantity } of cartItems) {
      const { sellerId, name, price } = products.get(productId)!;
      bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), { productId, name, price, quantity }]);
    }

    let orders;
    try {
      orders = await this.prisma.$transaction(async (tx) => {
        // Chặn checkout trùng: giỏ đã bị request khác xoá → huỷ
        const { count } = await tx.cartItem.deleteMany({ where: { id: { in: cartItems.map((i) => i.id) } } });
        if (count !== cartItems.length) throw new ConflictException('Cart changed, please retry');

        const created = [];
        for (const [sellerId, items] of bySeller) {
          const total = items.reduce((sum, i) => sum.add(new Prisma.Decimal(i.price).mul(i.quantity)), new Prisma.Decimal(0));
          created.push(
            await tx.order.create({
              data: { buyerId, sellerId, total, items: { create: items } },
              include: { items: true },
            }),
          );
        }
        return created;
      });
    } catch (e) {
      await this.products.release(stockItems);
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
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    if (user.role !== 'ADMIN' && ![order.buyerId, order.sellerId].includes(user.sub)) throw new ForbiddenException();
    return order;
  }

  // ADMIN / seller chủ đơn: đổi theo NEXT_STATUS; buyer chủ đơn: chỉ huỷ khi PENDING
  async updateStatus(id: string, status: OrderStatus, user: JwtPayload) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');

    const isManager = user.role === 'ADMIN' || order.sellerId === user.sub;
    const isBuyerCancel = order.buyerId === user.sub && order.status === 'PENDING' && status === 'CANCELLED';
    if (!isManager && !isBuyerCancel) throw new ForbiddenException();
    if (!NEXT_STATUS[order.status].includes(status)) throw new BadRequestException(`Cannot change ${order.status} → ${status}`);

    // Chỉ cập nhật nếu status chưa bị request khác đổi
    const { count } = await this.prisma.order.updateMany({ where: { id, status: order.status }, data: { status } });
    if (!count) throw new ConflictException('Order status changed, please retry');

    if (status === 'CANCELLED') await this.products.release(order.items.map(({ productId, quantity }) => ({ productId, quantity })));
    this.events.publish(ORDER_STATUS_CHANGED, {
      orderId: id,
      buyerId: order.buyerId,
      sellerId: order.sellerId,
      from: order.status,
      to: status,
      changedBy: user.sub,
    } satisfies OrderStatusChangedEvent);
    return { ...order, status };
  }
}
