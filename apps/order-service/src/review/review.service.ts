import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { REVIEW_CREATED, type JwtPayload, type ReviewCreatedEvent } from '@ecommerce/shared';
import { EventsService } from '../events/events.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewDto, ReplyReviewDto, ReviewQuery } from './dto/review.dto.js';

@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsService,
  ) {}

  // Buyer đánh giá item thuộc đơn DELIVERED của mình, mỗi item 1 lần
  async create(dto: CreateReviewDto, buyerId: string) {
    const item = await this.prisma.orderItem.findUnique({ where: { id: dto.orderItemId }, include: { order: true } });
    if (!item) throw new NotFoundException('Order item not found');
    if (item.order.buyerId !== buyerId) throw new ForbiddenException();
    if (item.order.status !== 'DELIVERED') throw new BadRequestException('Chỉ đánh giá được đơn đã giao');
    try {
      // Review + outbox cùng transaction → Product Service cộng điểm (10.11)
      return await this.prisma.$transaction(async (tx) => {
        const review = await tx.review.create({
          data: {
            orderItemId: item.id,
            orderId: item.orderId,
            productId: item.productId,
            sellerId: item.order.sellerId,
            buyerId,
            variantLabel: item.variantLabel,
            rating: dto.rating,
            content: dto.content?.trim() || null,
            images: dto.images ?? [],
            anonymous: dto.anonymous ?? false,
          },
        });
        await this.events.enqueue(tx, REVIEW_CREATED, { reviewId: review.id, productId: review.productId, rating: review.rating } satisfies ReviewCreatedEvent);
        return review;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Sản phẩm này đã được đánh giá');
      throw error;
    }
  }

  // Public: đánh giá 1 sản phẩm + điểm trung bình, phân bố sao; ẩn danh → buyerId null
  async listByProduct(query: ReviewQuery) {
    if (!query.productId) throw new BadRequestException('productId is required');
    const where = { productId: query.productId, ...(query.rating && { rating: query.rating }) };
    const [items, total, groups] = await Promise.all([
      this.prisma.review.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
      this.prisma.review.count({ where }),
      this.prisma.review.groupBy({ by: ['rating'], where: { productId: query.productId }, _count: true }),
    ]);
    const distribution = [1, 2, 3, 4, 5].map((rating) => groups.find((g) => g.rating === rating)?._count ?? 0);
    const count = distribution.reduce((sum, n) => sum + n, 0);
    const average = count ? Math.round((distribution.reduce((sum, n, i) => sum + n * (i + 1), 0) / count) * 10) / 10 : 0;
    return {
      items: items.map((review) => ({ ...review, buyerId: review.anonymous ? null : review.buyerId })),
      total,
      page: query.page,
      limit: query.limit,
      summary: { average, count, distribution },
    };
  }

  // Seller: đánh giá sản phẩm của shop mình (ADMIN: tất cả)
  async listBySeller(query: ReviewQuery, user: JwtPayload) {
    const where: Prisma.ReviewWhereInput = {
      ...(user.role !== 'ADMIN' && { sellerId: user.sub }),
      ...(query.productId && { productId: query.productId }),
      ...(query.rating && { rating: query.rating }),
      ...(query.replied && { reply: query.replied === 'true' ? { not: null } : null }),
    };
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: { orderItem: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.review.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  // Seller chủ shop phản hồi 1 lần
  async reply(id: string, dto: ReplyReviewDto, user: JwtPayload) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Review not found');
    if (user.role !== 'ADMIN' && review.sellerId !== user.sub) throw new ForbiddenException();
    const { count } = await this.prisma.review.updateMany({ where: { id, reply: null }, data: { reply: dto.reply.trim(), repliedAt: new Date() } });
    if (!count) throw new ConflictException('Đánh giá đã được phản hồi');
    return this.prisma.review.findUnique({ where: { id } });
  }
}
