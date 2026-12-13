import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export const RECENT_LIMIT = 20;

@Injectable()
export class RecentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, limit: number) {
    const rows = await this.prisma.recentView.findMany({
      where: { userId },
      include: { product: { include: { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' } } } } },
      orderBy: { viewedAt: 'desc' },
      take: limit,
    });
    return rows.map(({ product, viewedAt }) => ({ ...product, viewedAt }));
  }

  async record(userId: string, productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) throw new NotFoundException('Product not found');
    const viewedAt = new Date();
    await this.prisma.recentView.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId, viewedAt }, update: { viewedAt } });
    await this.trim(userId);
    return { viewed: true };
  }

  // Gộp lịch sử khách khi đăng nhập: productIds mới nhất trước, xem ngay trước đăng nhập → đứng đầu
  async merge(userId: string, productIds: string[]) {
    const existing = await this.prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true } });
    const ids = new Set(existing.map((p) => p.id));
    const now = Date.now();
    await this.prisma.$transaction(
      productIds.filter((id) => ids.has(id)).map((productId, i) => {
        const viewedAt = new Date(now - i);
        return this.prisma.recentView.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId, viewedAt }, update: { viewedAt } });
      }),
    );
    await this.trim(userId);
    return { merged: ids.size };
  }

  async clear(userId: string) {
    await this.prisma.recentView.deleteMany({ where: { userId } });
  }

  // Giữ RECENT_LIMIT dòng mới nhất
  private async trim(userId: string) {
    const old = await this.prisma.recentView.findMany({ where: { userId }, orderBy: { viewedAt: 'desc' }, skip: RECENT_LIMIT, select: { productId: true } });
    if (old.length) await this.prisma.recentView.deleteMany({ where: { userId, productId: { in: old.map((r) => r.productId) } } });
  }
}
