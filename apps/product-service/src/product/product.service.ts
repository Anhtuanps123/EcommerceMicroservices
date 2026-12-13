import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { callService, type JwtPayload } from '@ecommerce/shared';
import { CacheService } from '../cache/cache.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductDto, ListProductsQuery, type ProductSort, UpdateProductDto, VariantGroupDto, ProductVariantDto } from './dto/product.dto.js';
import { ReleaseStockDto, StockDto } from './dto/stock.dto.js';

// Liên quan (10.11) = trong các sp khớp tên, ưu tiên bán chạy rồi đánh giá cao, mới hơn
const PRODUCT_ORDER: Record<ProductSort, Prisma.ProductOrderByWithRelationInput[]> = {
  relevance: [{ soldCount: 'desc' }, { ratingAvg: 'desc' }, { createdAt: 'desc' }],
  newest: [{ createdAt: 'desc' }],
  best_selling: [{ soldCount: 'desc' }, { createdAt: 'desc' }],
  rating: [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }, { createdAt: 'desc' }],
  price_asc: [{ price: 'asc' }],
  price_desc: [{ price: 'desc' }],
  discount: [{ discountPercent: 'desc' }, { soldCount: 'desc' }, { createdAt: 'desc' }],
};

@Injectable()
export class ProductService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ProductService.name);
  private timer?: ReturnType<typeof setInterval>;
  private reconciling = false;
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.reconcileReservations(), 60_000);
    this.timer.unref();
    void this.reconcileReservations();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  findAll({ page, limit, ids, categoryId, sellerId, search, sort = search ? 'relevance' : 'newest', minPrice, maxPrice, minRating, onSale }: ListProductsQuery) {
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) throw new BadRequestException('minPrice must be <= maxPrice');
    const key = `list:${JSON.stringify({ page, limit, ids, categoryId, sellerId, search, sort, minPrice, maxPrice, minRating, onSale })}`;
    return this.cache.wrap(key, async () => {
      const where: Prisma.ProductWhereInput = {
        id: ids ? { in: ids } : undefined,
        categoryId,
        sellerId,
        name: search ? { contains: search, mode: 'insensitive' } : undefined,
        price: minPrice !== undefined || maxPrice !== undefined ? { gte: minPrice, lte: maxPrice } : undefined,
        ratingAvg: minRating ? { gte: minRating } : undefined,
        discountPercent: onSale ? { gt: 0 } : undefined,
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.product.findMany({
          where,
          include: { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' } } },
          orderBy: [...PRODUCT_ORDER[sort], { id: 'desc' }],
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
        include: { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' } }, variants: true },
      }),
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // Gợi ý (10.10): sp còn hàng cùng danh mục với sp gốc (bán chạy → đánh giá cao → mới),
  // thiếu → bù bán chạy toàn sàn; luôn bỏ chính sp gốc
  recommend(ids: string[], limit: number) {
    return this.cache.wrap(`rec:${[...ids].sort().join(',')}:${limit}`, async () => {
      const include = { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' as const } } };
      const seeds = ids.length ? await this.prisma.product.findMany({ where: { id: { in: ids } }, select: { categoryId: true } }) : [];
      const categoryIds = [...new Set(seeds.map((p) => p.categoryId).filter((id): id is string => !!id))];
      const items = categoryIds.length
        ? await this.prisma.product.findMany({ where: { categoryId: { in: categoryIds }, id: { notIn: ids }, stock: { gt: 0 } }, include, orderBy: [...PRODUCT_ORDER.relevance, { id: 'desc' }], take: limit })
        : [];
      if (items.length < limit) {
        items.push(...(await this.prisma.product.findMany({
          where: { id: { notIn: [...ids, ...items.map((p) => p.id)] }, stock: { gt: 0 } },
          include, orderBy: [...PRODUCT_ORDER.best_selling, { id: 'desc' }], take: limit - items.length,
        })));
      }
      return items;
    });
  }

  // Order Service dùng khi hiển thị giỏ: một truy vấn cho nhiều product ID, tránh N HTTP request.
  lookup(ids: string[]) {
    return this.prisma.product.findMany({
      where: { id: { in: ids } },
      include: { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' } }, variants: true },
    });
  }

  async create(dto: CreateProductDto, user: JwtPayload) {
    const { images, variantGroups, variants, ...base } = dto;
    validateVariants(variantGroups, variants);
    validateImages(images);
    const stock = variants?.length ? variants.reduce((n, v) => n + v.stock, 0) : base.stock;
    const product = await this.prisma.product.create({ data: {
      ...base, ...pricing(variants?.length ? cheapest(variants) : base), stock, sellerId: user.sub, imageUrl: images?.[0] ?? base.imageUrl,
      variantGroups: variantGroups as unknown as Prisma.InputJsonValue | undefined,
      images: images?.length ? { create: images.map((url, position) => ({ url, position })) } : undefined,
      variants: variants?.length ? { create: variants.map((v) => ({ ...v, sellerId: user.sub })) } : undefined,
    }, include: { images: true, variants: true } }).catch(handleError);
    await this.cache.invalidate();
    return product;
  }

  async update(id: string, dto: UpdateProductDto, user: JwtPayload) {
    await this.checkOwner(id, user);
    const { images, variantGroups, variants, ...base } = dto;
    if (variantGroups || variants) validateVariants(variantGroups, variants);
    validateImages(images);
    const product = await this.prisma.$transaction(async (tx) => {
      const current = await tx.product.findUniqueOrThrow({ where: { id }, include: { variants: true } });
      if (variants) {
        const skus = variants.map((v) => v.sku);
        const conflicting = await tx.productVariant.findFirst({ where: { sellerId: current.sellerId, sku: { in: skus }, productId: { not: id } } });
        if (conflicting) throw new ConflictException('SKU already exists in this shop');
        const combination = (value: { option1: string; option2?: string | null }) => JSON.stringify([value.option1, value.option2 ?? null]);
        const existingByCombination = new Map(current.variants.map((variant) => [combination(variant), variant]));
        const keptIds = variants.map((variant) => existingByCombination.get(combination(variant))?.id).filter((value): value is string => !!value);
        await tx.productVariant.deleteMany({ where: { productId: id, id: { notIn: keptIds } } });
        // Free the seller-wide unique SKUs before applying renames or swaps.
        for (const existing of current.variants.filter((variant) => keptIds.includes(variant.id))) {
          await tx.productVariant.update({ where: { id: existing.id }, data: { sku: `__tmp_${randomUUID()}` } });
        }
        for (const variant of variants) {
          const existing = existingByCombination.get(combination(variant));
          if (existing) await tx.productVariant.update({ where: { id: existing.id }, data: { ...variant, originalPrice: variant.originalPrice ?? null } });
          else await tx.productVariant.create({ data: { ...variant, productId: id, sellerId: current.sellerId } });
        }
      }
      if (images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({ data: images.map((url, position) => ({ productId: id, url, position })) });
      }
      // Giá: có phân loại mới → phân loại rẻ nhất; phân loại cũ giữ nguyên → giá hiện tại; không → base, thiếu trường lấy hiện tại
      const price = variants?.length ? cheapest(variants)
        : current.variants.length && !variants ? { price: current.price, originalPrice: current.originalPrice }
        : { price: base.price ?? current.price, originalPrice: base.originalPrice !== undefined ? base.originalPrice : current.originalPrice };
      return tx.product.update({ where: { id }, data: {
        ...base,
        ...pricing(price),
        ...(current.variants.length && !variants ? { stock: current.stock } : {}),
        ...(images ? { imageUrl: images[0] ?? null } : {}),
        // Bỏ hết phân loại (variants = []) → xoá variantGroups, giá/tồn kho lấy từ base
        ...(variantGroups !== undefined || variants ? { variantGroups: variantGroups?.length ? (variantGroups as unknown as Prisma.InputJsonValue) : Prisma.DbNull } : {}),
        ...(variants?.length ? { stock: variants.reduce((n, v) => n + v.stock, 0) } : {}),
      }, include: { images: { orderBy: { position: 'asc' } }, variants: true } });
    }).catch(handleError);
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
  async reserve({ items, reservationId }: StockDto) {
    if (reservationId) {
      const existing = await this.prisma.stockReservation.findUnique({ where: { id: reservationId } });
      if (existing) {
        if (existing.status === 'RELEASED') throw new ConflictException('Reservation already released');
        if (JSON.stringify(existing.items) !== JSON.stringify(items)) throw new ConflictException('Reservation payload changed');
        return existing.snapshot;
      }
    }
    const products = await this.prisma.$transaction(async (tx) => {
      if (reservationId) await tx.stockReservation.create({ data: { id: reservationId, items: items as unknown as Prisma.InputJsonValue, snapshot: [], expiresAt: new Date(Date.now() + 15 * 60_000) } });
      const reserved: { id: string; variantId?: string; name: string; price: Prisma.Decimal; sellerId: string; variantLabel?: string; sku?: string }[] = [];
      for (const { productId, variantId, quantity } of items) {
        const product = await tx.product.findUnique({ where: { id: productId }, include: { variants: true } });
        if (!product) throw new NotFoundException(`Product ${productId} not found`);
        if (!!product.variants.length !== !!variantId) throw new BadRequestException('Choose a valid product variant');
        const variant = variantId ? product.variants.find((v) => v.id === variantId) : undefined;
        if (variantId && !variant) throw new NotFoundException(`Variant ${variantId} not found`);
        const { count } = variant ? await tx.productVariant.updateMany({ where: { id: variant.id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } })
          : await tx.product.updateMany({ where: { id: productId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
        if (!count) throw new ConflictException(`Product ${productId} out of stock`);
        if (variant) await tx.product.update({ where: { id: productId }, data: { stock: { decrement: quantity } } });
        reserved.push({ id: productId, variantId, name: product.name, price: variant?.price ?? product.price, sellerId: product.sellerId,
          variantLabel: variant ? [variant.option1, variant.option2].filter(Boolean).join(' · ') : undefined, sku: variant?.sku });
      }
      if (reservationId) await tx.stockReservation.update({ where: { id: reservationId }, data: { snapshot: reserved as unknown as Prisma.InputJsonValue } });
      return reserved;
    }).catch(async (error: unknown) => {
      if (reservationId && error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const existing = await this.prisma.stockReservation.findUnique({ where: { id: reservationId } });
        if (existing && JSON.stringify(existing.items) === JSON.stringify(items) && existing.status !== 'RELEASED') return existing.snapshot;
      }
      throw error;
    });
    await this.cache.invalidate();
    return products;
  }

  async confirmReservation(id: string) {
    const { count } = await this.prisma.stockReservation.updateMany({ where: { id, status: 'HELD' }, data: { status: 'CONFIRMED' } });
    if (!count && !(await this.prisma.stockReservation.findFirst({ where: { id, status: 'CONFIRMED' } }))) throw new ConflictException('Reservation unavailable');
  }

  async releaseReservation(id: string, retry = true): Promise<void> {
    const changed = await this.prisma.$transaction(async (tx) => {
      const reservation = await tx.stockReservation.findUnique({ where: { id } });
      // Release đến trước reserve (request reserve còn treo) → ghi RELEASED để reserve đến sau bị từ chối
      if (!reservation) {
        await tx.stockReservation.create({ data: { id, items: [], snapshot: [], status: 'RELEASED', expiresAt: new Date() } });
        return false;
      }
      if (reservation.status === 'RELEASED') return false;
      const { count } = await tx.stockReservation.updateMany({ where: { id, status: 'HELD' }, data: { status: 'RELEASED' } });
      if (!count) return false;
      for (const item of reservation.items as unknown as { productId: string; variantId?: string; quantity: number }[]) {
        if (item.variantId) {
          const { count: updated } = await tx.productVariant.updateMany({ where: { id: item.variantId, productId: item.productId }, data: { stock: { increment: item.quantity } } });
          if (updated) await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        } else await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      }
      return true;
    }).catch((error: unknown) => {
      // Reserve song song vừa commit trước bản ghi RELEASED → reservation đã có, release lại 1 lần
      if (retry && error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return this.releaseReservation(id, false).then(() => false);
      throw error;
    });
    if (changed) await this.cache.invalidate();
  }

  private async reconcileReservations() {
    if (this.reconciling) return;
    this.reconciling = true;
    try {
      const expired = await this.prisma.stockReservation.findMany({ where: { status: 'HELD', expiresAt: { lt: new Date() } }, orderBy: { expiresAt: 'asc' }, take: 50 });
      for (const reservation of expired) {
        try {
          const response = await callService(`${this.config.getOrThrow('ORDER_SERVICE_URL')}/internal/checkout-attempts/${reservation.id}/reconcile`, {
            service: 'order', timeoutMs: 3_000, logger: this.logger,
            method: 'POST', headers: { 'x-internal-key': this.config.getOrThrow('INTERNAL_API_KEY') },
          });
          // Order không có attempt (chưa từng tạo đơn) → hoàn kho
          if (response.status === 404) { await this.releaseReservation(reservation.id); continue; }
          if (!response.ok) continue;
          const { status } = await response.json() as { status: string };
          if (status === 'COMMITTED') await this.confirmReservation(reservation.id);
          if (status === 'EXPIRED') await this.releaseReservation(reservation.id);
        } catch (error) {
          this.logger.warn(`Reservation ${reservation.id} reconcile failed: ${(error as Error).message}`);
        }
      }
    } catch (error) {
      this.logger.error(`Reservation scan failed: ${(error as Error).message}`);
    } finally {
      this.reconciling = false;
    }
  }

  // Hoàn stock (huỷ đơn / tạo đơn lỗi), product đã bị xoá thì bỏ qua
  // Hoàn stock idempotent: cùng operationId chỉ cộng stock một lần (retry huỷ đơn an toàn)
  async release({ items, operationId }: ReleaseStockDto) {
    await this.prisma.$transaction(async (tx) => {
      const { count: created } = await tx.stockRelease.createMany({ data: { operationId }, skipDuplicates: true });
      if (!created) return;
      for (const { productId, variantId, quantity } of items) {
        if (variantId) {
          const { count } = await tx.productVariant.updateMany({ where: { id: variantId, productId }, data: { stock: { increment: quantity } } });
          if (count) await tx.product.updateMany({ where: { id: productId }, data: { stock: { increment: quantity } } });
        } else await tx.product.updateMany({ where: { id: productId }, data: { stock: { increment: quantity } } });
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
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('SKU or variant option already exists in this shop');
  throw e;
}

type Price = number | Prisma.Decimal;

// 10.20: giá gốc phải > giá bán; % giảm lưu sẵn để lọc / sort (tối thiểu 1%)
export function pricing({ price, originalPrice }: { price: Price; originalPrice?: Price | null }) {
  if (originalPrice == null) return { price, originalPrice: null, discountPercent: 0 };
  if (Number(originalPrice) <= Number(price)) throw new BadRequestException('originalPrice must be greater than price');
  return { price, originalPrice, discountPercent: Math.max(1, Math.round((1 - Number(price) / Number(originalPrice)) * 100)) };
}

function cheapest(variants: ProductVariantDto[]) {
  return variants.reduce((min, v) => (v.price < min.price ? v : min));
}

function validateImages(images?: string[]) {
  if (!images) return;
  if (new Set(images).size !== images.length || images.some((url) => !/^https?:\/\//.test(url) && !/^\/products\/media\/[a-f0-9-]+$/.test(url)))
    throw new BadRequestException('Invalid product images');
}

function validateVariants(groups?: VariantGroupDto[], variants?: ProductVariantDto[]) {
  if (!groups?.length && !variants?.length) return;
  if (!groups?.length || !variants?.length) throw new BadRequestException('Variant groups and SKUs are required together');
  if (groups.some((group) => !group.name.trim() || new Set(group.options.map((o) => o.trim())).size !== group.options.length || group.options.some((o) => !o.trim())))
    throw new BadRequestException('Variant options must be unique and nonempty');
  const combinations = groups[0].options.flatMap((one) => (groups[1]?.options ?? [undefined]).map((two) => `${one}\0${two ?? ''}`));
  const supplied = variants.map((variant) => `${variant.option1}\0${variant.option2 ?? ''}`);
  if (supplied.length !== combinations.length || new Set(supplied).size !== supplied.length || combinations.some((key) => !supplied.includes(key)))
    throw new BadRequestException('Each variant combination needs exactly one SKU');
  if (new Set(variants.map((v) => v.sku)).size !== variants.length) throw new BadRequestException('SKU must be unique');
  if (variants.some((v) => v.originalPrice != null && v.originalPrice <= v.price)) throw new BadRequestException('originalPrice must be greater than price');
}
