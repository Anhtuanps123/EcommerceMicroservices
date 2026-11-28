import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { CacheService } from '../cache/cache.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductDto, ListProductsQuery, UpdateProductDto, VariantGroupDto, ProductVariantDto } from './dto/product.dto.js';
import { ReleaseStockDto, StockDto } from './dto/stock.dto.js';

@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  findAll({ page, limit, categoryId, sellerId, search, sort = 'newest' }: ListProductsQuery) {
    const key = `list:${JSON.stringify({ page, limit, categoryId, sellerId, search, sort })}`;
    return this.cache.wrap(key, async () => {
      const where: Prisma.ProductWhereInput = {
        categoryId,
        sellerId,
        name: search ? { contains: search, mode: 'insensitive' } : undefined,
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.product.findMany({
          where,
          include: { category: { select: { id: true, name: true } }, images: { orderBy: { position: 'asc' } } },
          orderBy: sort === 'newest' ? [{ createdAt: 'desc' }, { id: 'desc' }] : [{ price: sort === 'price_asc' ? 'asc' : 'desc' }, { id: 'asc' }],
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

  async create(dto: CreateProductDto, user: JwtPayload) {
    const { images, variantGroups, variants, ...base } = dto;
    validateVariants(variantGroups, variants);
    validateImages(images);
    const price = variants?.length ? Math.min(...variants.map((v) => v.price)) : base.price;
    const stock = variants?.length ? variants.reduce((n, v) => n + v.stock, 0) : base.stock;
    const product = await this.prisma.product.create({ data: {
      ...base, price, stock, sellerId: user.sub, imageUrl: images?.[0] ?? base.imageUrl,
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
        await tx.productVariant.deleteMany({ where: { productId: id, sku: { notIn: skus } } });
        for (const variant of variants) await tx.productVariant.upsert({
          where: { sellerId_sku: { sellerId: current.sellerId, sku: variant.sku } },
          update: { ...variant },
          create: { ...variant, productId: id, sellerId: current.sellerId },
        });
      }
      if (images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({ data: images.map((url, position) => ({ productId: id, url, position })) });
      }
      return tx.product.update({ where: { id }, data: {
        ...base,
        ...(current.variants.length && !variants ? { price: current.price, stock: current.stock } : {}),
        ...(images ? { imageUrl: images[0] ?? null } : {}),
        // Bỏ hết phân loại (variants = []) → xoá variantGroups, giá/tồn kho lấy từ base
        ...(variantGroups !== undefined || variants ? { variantGroups: variantGroups?.length ? (variantGroups as unknown as Prisma.InputJsonValue) : Prisma.DbNull } : {}),
        ...(variants?.length ? { price: Math.min(...variants.map((v) => v.price)), stock: variants.reduce((n, v) => n + v.stock, 0) } : {}),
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
  async reserve({ items }: StockDto) {
    const products = await this.prisma.$transaction(async (tx) => {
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
      return reserved;
    });
    await this.cache.invalidate();
    return products;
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
}
