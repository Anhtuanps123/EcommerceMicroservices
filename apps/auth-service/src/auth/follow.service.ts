import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class FollowService {
  constructor(private readonly prisma: PrismaService) {}

  async list(followerId: string, page: number, limit: number) {
    const where = { followerId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.shopFollow.findMany({
        where,
        include: { seller: { select: { id: true, fullName: true, role: true, _count: { select: { followers: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.shopFollow.count({ where }),
    ]);
    const items = rows.map(({ seller: { _count, ...seller }, createdAt }) => ({ ...seller, followers: _count.followers, followedAt: createdAt }));
    return { items, total, page, limit };
  }

  async status(followerId: string, sellerId: string) {
    const [follow, followers] = await this.prisma.$transaction([
      this.prisma.shopFollow.findUnique({ where: { followerId_sellerId: { followerId, sellerId } } }),
      this.prisma.shopFollow.count({ where: { sellerId } }),
    ]);
    return { following: !!follow, followers };
  }

  async follow(followerId: string, sellerId: string) {
    if (followerId === sellerId) throw new BadRequestException('Không thể theo dõi chính mình');
    const seller = await this.prisma.user.findUnique({ where: { id: sellerId }, select: { role: true } });
    if (seller?.role !== 'SELLER') throw new NotFoundException('Shop not found');
    await this.prisma.shopFollow.createMany({ data: { followerId, sellerId }, skipDuplicates: true });
    return this.status(followerId, sellerId);
  }

  async unfollow(followerId: string, sellerId: string) {
    await this.prisma.shopFollow.deleteMany({ where: { followerId, sellerId } });
    return this.status(followerId, sellerId);
  }
}
