import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RecommendationService {
  constructor(private readonly prisma: PrismaService) {}

  // Mua kèm (10.10): sp khác mà người mua của các sp gốc cũng đã mua (đơn không huỷ, mọi shop),
  // xếp theo số người mua chung ↓ rồi tổng số lượng ↓; không có dữ liệu → [] (web bù gợi ý cùng danh mục)
  async boughtTogether(productIds: string[], limit: number) {
    const rows = await this.prisma.$queryRaw<{ productId: string }[]>`
      WITH buyers AS (
        SELECT DISTINCT o."buyerId" FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
        WHERE i."productId" = ANY(${productIds}) AND o.status <> 'CANCELLED'
      )
      SELECT i."productId" FROM "OrderItem" i
      JOIN "Order" o ON o.id = i."orderId" JOIN buyers b ON b."buyerId" = o."buyerId"
      WHERE o.status <> 'CANCELLED' AND NOT (i."productId" = ANY(${productIds}))
      GROUP BY i."productId"
      ORDER BY COUNT(DISTINCT o."buyerId") DESC, SUM(i.quantity) DESC, i."productId"
      LIMIT ${limit}`;
    return rows.map((row) => row.productId);
  }
}
