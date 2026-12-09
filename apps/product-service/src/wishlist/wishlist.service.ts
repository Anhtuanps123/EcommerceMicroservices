import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, page: number, limit: number) {
    const where = { userId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.wishlist.findMany({
        where,
        include: { product: { include: { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' } } } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.wishlist.count({ where }),
    ]);
    return { items: items.map(({ product, createdAt }) => ({ ...product, likedAt: createdAt })), total, page, limit };
  }

  async ids(userId: string) {
    const rows = await this.prisma.wishlist.findMany({ where: { userId }, select: { productId: true }, orderBy: { createdAt: 'desc' }, take: 1000 });
    return rows.map((r) => r.productId);
  }

  async add(userId: string, productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) throw new NotFoundException('Product not found');
    await this.prisma.wishlist.createMany({ data: { userId, productId }, skipDuplicates: true });
    return { liked: true };
  }

  async remove(userId: string, productId: string) {
    await this.prisma.wishlist.deleteMany({ where: { userId, productId } });
  }
}
