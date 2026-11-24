import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { CacheService } from '../cache/cache.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductDto, ListProductsQuery, UpdateProductDto } from './dto/product.dto.js';
import { ReleaseStockDto, StockDto } from './dto/stock.dto.js';

@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  findAll({ page, limit, categoryId, sellerId, search }: ListProductsQuery) {
    const key = `list:${JSON.stringify({ page, limit, categoryId, sellerId, search })}`;
    return this.cache.wrap(key, async () => {
      const where: Prisma.ProductWhereInput = {
        categoryId,
        sellerId,
        name: search ? { contains: search, mode: 'insensitive' } : undefined,
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.product.findMany({
          where,
          include: { category: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.product.count({ where }),
      ]);
      return { items, total, page, limit };
    });
  }

  async findOne(id: string) {
    const product = await this.cache.wrap(`detail:${id}`, () =>
      this.prisma.product.findUnique({
        where: { id },
        include: { category: { select: { id: true, name: true } } },
      }),
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto, user: JwtPayload) {
    const product = await this.prisma.product
      .create({
        data: {
          name: dto.name,
          description: dto.description,
          price: dto.price,
          stock: dto.stock,
          imageUrl: dto.imageUrl,
          categoryId: dto.categoryId,
          sellerId: user.sub,
        },
      })
      .catch(handleError);
    await this.cache.invalidate();
    return product;
  }

  async update(id: string, dto: UpdateProductDto, user: JwtPayload) {
    await this.checkOwner(id, user);
    const product = await this.prisma.product.update({ where: { id }, data: dto }).catch(handleError);
    await this.cache.invalidate();
    return product;
  }

  async remove(id: string, user: JwtPayload) {
    await this.checkOwner(id, user);
    await this.prisma.product.delete({ where: { id } });
    await this.cache.invalidate();
  }

  // Trừ stock tất cả item trong 1 transaction, thiếu 1 item → rollback toàn bộ
  // Trả giá/seller hiện tại để Order Service lưu snapshot
  async reserve({ items }: StockDto) {
    const products = await this.prisma.$transaction(async (tx) => {
      for (const { productId, quantity } of items) {
        const { count } = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (count) continue;
        const exists = await tx.product.count({ where: { id: productId } });
        if (!exists) throw new NotFoundException(`Product ${productId} not found`);
        throw new ConflictException(`Product ${productId} out of stock`);
      }
      return tx.product.findMany({
        where: { id: { in: items.map((i) => i.productId) } },
        select: { id: true, name: true, price: true, sellerId: true, stock: true },
      });
    });
    await this.cache.invalidate();
    return products;
  }

  // Hoàn stock (huỷ đơn / tạo đơn lỗi), product đã bị xoá thì bỏ qua
  async release({ items, operationId }: ReleaseStockDto) {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.stockRelease.createMany({ data: { operationId }, skipDuplicates: true });
      if (!count) return;
      for (const { productId, quantity } of items) {
        await tx.product.updateMany({ where: { id: productId }, data: { stock: { increment: quantity } } });
      }
    });
    await this.cache.invalidate();
  }

  // SELLER chỉ thao tác sản phẩm của mình, ADMIN thao tác tất cả
  private async checkOwner(id: string, user: JwtPayload) {
    const product = await this.prisma.product.findUnique({ where: { id }, select: { sellerId: true } });
    if (!product) throw new NotFoundException('Product not found');
    if (user.role !== 'ADMIN' && product.sellerId !== user.sub) throw new ForbiddenException();
  }
}

function handleError(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
    throw new BadRequestException('Category not found');
  }
  throw e;
}
