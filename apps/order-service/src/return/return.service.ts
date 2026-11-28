import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  RETURN_CREATED,
  RETURN_RESPONSE_HOURS,
  RETURN_STATUS_CHANGED,
  RETURN_WINDOW_DAYS,
  type JwtPayload,
  type ReturnStatus,
  type ReturnStatusChangedEvent,
} from '@ecommerce/shared';
import { Prisma } from '../generated/prisma/client.js';
import { EventsService } from '../events/events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReturnDto, ReturnQuery, UpdateReturnStatusDto } from './dto/return.dto.js';

const DAY = 24 * 60 * 60 * 1000;
const include = {
  items: { include: { orderItem: { select: { name: true, variantLabel: true, price: true, quantity: true, productId: true } } } },
} satisfies Prisma.ReturnRequestInclude;

// Bước hợp lệ: from → to, ai được làm
const STEPS: Partial<Record<ReturnStatus, Partial<Record<ReturnStatus, 'seller' | 'buyer'>>>> = {
  REQUESTED: { APPROVED: 'seller', REJECTED: 'seller' },
  APPROVED: { SHIPPED_BACK: 'buyer' },
  SHIPPED_BACK: { RECEIVED: 'seller' },
  RECEIVED: { REFUNDED: 'seller' },
};

@Injectable()
export class ReturnService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsService,
  ) {}

  // Buyer gửi yêu cầu: đơn DELIVERED của mình, trong 7 ngày sau giao, số lượng ≤ đã mua; 1 yêu cầu / đơn
  async create(dto: CreateReturnDto, buyerId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { items: true, history: { where: { status: 'DELIVERED' }, take: 1 } },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.buyerId !== buyerId) throw new ForbiddenException();
    if (order.status !== 'DELIVERED') throw new BadRequestException('Chỉ trả hàng được đơn đã giao');
    const deliveredAt = order.history[0]?.createdAt ?? order.updatedAt;
    if (Date.now() - deliveredAt.getTime() > RETURN_WINDOW_DAYS * DAY) throw new BadRequestException(`Đã quá ${RETURN_WINDOW_DAYS} ngày kể từ khi giao`);
    if (new Set(dto.items.map((item) => item.orderItemId)).size !== dto.items.length) throw new BadRequestException('Sản phẩm bị trùng');

    let itemsTotal = new Prisma.Decimal(0);
    for (const { orderItemId, quantity } of dto.items) {
      const item = order.items.find((i) => i.id === orderItemId);
      if (!item) throw new BadRequestException('Sản phẩm không thuộc đơn hàng');
      if (quantity > item.quantity) throw new BadRequestException(`${item.name}: chỉ mua ${item.quantity}`);
      itemsTotal = itemsTotal.add(item.price.mul(quantity));
    }
    // Trừ phần voucher đã giảm theo tỷ lệ tiền hàng trả lại, không vượt số khách đã thanh toán
    const paidRatio = order.subtotal.gt(0) ? new Prisma.Decimal(1).sub(order.discount.div(order.subtotal)) : new Prisma.Decimal(1);
    const refundAmount = Prisma.Decimal.min(itemsTotal.mul(paidRatio).toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN), order.total);

    try {
      const request = await this.prisma.returnRequest.create({
        data: {
          orderId: order.id,
          buyerId,
          sellerId: order.sellerId,
          reason: dto.reason.trim(),
          description: dto.description?.trim() || null,
          images: dto.images ?? [],
          refundAmount,
          bankName: dto.bankName.trim(),
          bankAccount: dto.bankAccount.trim(),
          accountHolder: dto.accountHolder.trim(),
          deadline: new Date(Date.now() + RETURN_RESPONSE_HOURS * 60 * 60 * 1000),
          items: { create: dto.items },
          history: { create: { status: 'REQUESTED', changedBy: buyerId } },
        },
        include,
      });
      this.publish(RETURN_CREATED, request, null, buyerId);
      return request;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Đơn này đã có yêu cầu trả hàng');
      throw error;
    }
  }

  async list(query: ReturnQuery, user: JwtPayload, as: 'buyer' | 'seller') {
    await this.autoApprove();
    const where: Prisma.ReturnRequestWhereInput = {
      ...(as === 'buyer' ? { buyerId: user.sub } : user.role !== 'ADMIN' && { sellerId: user.sub }),
      ...(query.status && { status: query.status }),
    };
    const [items, total] = await Promise.all([
      this.prisma.returnRequest.findMany({ where, include, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
      this.prisma.returnRequest.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async findOne(id: string, user: JwtPayload) {
    await this.autoApprove();
    const request = await this.prisma.returnRequest.findUnique({ where: { id }, include: { ...include, history: { orderBy: { createdAt: 'asc' } } } });
    if (!request) throw new NotFoundException('Return request not found');
    if (user.role !== 'ADMIN' && ![request.buyerId, request.sellerId].includes(user.sub)) throw new ForbiddenException();
    return request;
  }

  // Đổi trạng thái theo STEPS; updateMany where status cũ → đổi đồng thời 409; REFUNDED → đơn paymentStatus REFUNDED
  async updateStatus(id: string, dto: UpdateReturnStatusDto, user: JwtPayload) {
    await this.autoApprove();
    const request = await this.prisma.returnRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException('Return request not found');
    const actor = STEPS[request.status]?.[dto.status];
    if (!actor) throw new BadRequestException(`Không thể chuyển ${request.status} → ${dto.status}`);
    const allowed = actor === 'buyer' ? request.buyerId === user.sub : request.sellerId === user.sub || user.role === 'ADMIN';
    if (!allowed) throw new ForbiddenException();
    if (dto.status === 'REJECTED' && !dto.rejectReason?.trim()) throw new BadRequestException('Nhập lý do từ chối');
    if (dto.status === 'SHIPPED_BACK' && !(dto.carrier?.trim() && dto.trackingCode?.trim())) throw new BadRequestException('Nhập đơn vị vận chuyển và mã vận đơn');

    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.returnRequest.updateMany({
        where: { id, status: request.status },
        data: {
          status: dto.status,
          ...(dto.status === 'REJECTED' && { rejectReason: dto.rejectReason!.trim() }),
          ...(dto.status === 'SHIPPED_BACK' && { carrier: dto.carrier!.trim(), trackingCode: dto.trackingCode!.trim() }),
        },
      });
      if (!count) throw new ConflictException('Yêu cầu vừa được cập nhật, tải lại trang');
      await tx.returnHistory.create({ data: { returnId: id, status: dto.status, changedBy: user.sub, note: dto.rejectReason?.trim() } });
      if (dto.status === 'REFUNDED') await tx.order.update({ where: { id: request.orderId }, data: { paymentStatus: 'REFUNDED' } });
    });
    this.publish(RETURN_STATUS_CHANGED, request, request.status, user.sub, dto.status);
    return this.findOne(id, user);
  }

  // Seller quá 48h chưa xử lý → tự chấp nhận (chạy lười khi đọc/ghi, không cần cron)
  private async autoApprove() {
    const overdue = await this.prisma.returnRequest.findMany({ where: { status: 'REQUESTED', deadline: { lt: new Date() } } });
    for (const request of overdue) {
      const { count } = await this.prisma.returnRequest.updateMany({ where: { id: request.id, status: 'REQUESTED' }, data: { status: 'APPROVED' } });
      if (!count) continue;
      await this.prisma.returnHistory.create({ data: { returnId: request.id, status: 'APPROVED', changedBy: 'SYSTEM', note: `Tự chấp nhận sau ${RETURN_RESPONSE_HOURS}h` } });
      this.publish(RETURN_STATUS_CHANGED, request, 'REQUESTED', 'SYSTEM', 'APPROVED');
    }
  }

  private publish(
    key: string,
    request: { id: string; orderId: string; buyerId: string; sellerId: string; status: ReturnStatus },
    from: ReturnStatus | null,
    changedBy: string,
    to: ReturnStatus = request.status,
  ) {
    const event: ReturnStatusChangedEvent = { returnId: request.id, orderId: request.orderId, buyerId: request.buyerId, sellerId: request.sellerId, from, to, changedBy };
    this.events.publish(key, event);
  }
}
