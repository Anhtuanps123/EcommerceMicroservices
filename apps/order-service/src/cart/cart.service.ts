import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductClient } from '../product/product.client.js';
import { AddCartItemDto, SelectCartItemsDto } from './dto/cart.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly products: ProductClient,
  ) {}

  // Giỏ kèm sản phẩm + biến thể hiện tại (product = null nếu sp đã xoá, variant = null nếu biến thể không còn)
  async get(userId: string) {
    const items = await this.prisma.cartItem.findMany({
      where: { cart: { userId } },
      orderBy: { createdAt: 'asc' },
      select: { productId: true, variantId: true, quantity: true, selected: true },
    });
    const products = new Map((await this.products.findMany([...new Set(items.map((item) => item.productId))])).map((product) => [product.id, product]));
    return {
      items: items.map((item) => ({
        ...item,
        variantId: item.variantId || null,
        product: products.get(item.productId) ?? null,
        variant: item.variantId ? (products.get(item.productId)?.variants?.find((v) => v.id === item.variantId) ?? null) : null,
      })),
    };
  }

  async addItem(userId: string, { productId, variantId = '', quantity }: AddCartItemDto) {
    const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    const key = { cartId_productId_variantId: { cartId: cart.id, productId, variantId } };
    const existing = await this.prisma.cartItem.findUnique({ where: key });
    if (!existing && await this.prisma.cartItem.count({ where: { cartId: cart.id } }) >= 100) throw new BadRequestException('Cart can contain at most 100 items');
    await this.checkStock(productId, variantId, quantity + (existing?.quantity ?? 0));

    await this.prisma.cartItem.upsert({
      where: key,
      create: { cartId: cart.id, productId, variantId, quantity },
      update: { quantity: { increment: quantity }, selected: true },
    });
    return this.get(userId);
  }

  // Tick / bỏ tick item (items trống → cả giỏ)
  async select(userId: string, { selected, items }: SelectCartItemsDto) {
    await this.prisma.cartItem.updateMany({
      where: {
        cart: { userId },
        ...(items && { OR: items.map(({ productId, variantId = '' }) => ({ productId, variantId })) }),
      },
      data: { selected },
    });
    return this.get(userId);
  }

  async updateItem(userId: string, productId: string, quantity: number, variantId = '') {
    await this.checkStock(productId, variantId, quantity);
    const { count } = await this.prisma.cartItem.updateMany({ where: { productId, variantId, cart: { userId } }, data: { quantity } });
    if (!count) throw new NotFoundException('Item not in cart');
    return this.get(userId);
  }

  async removeItem(userId: string, productId: string, variantId = '') {
    const { count } = await this.prisma.cartItem.deleteMany({ where: { productId, variantId, cart: { userId } } });
    if (!count) throw new NotFoundException('Item not in cart');
  }

  async clear(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { cart: { userId } } });
  }

  // Sp có biến thể bắt buộc chọn biến thể; stock kiểm theo biến thể
  private async checkStock(productId: string, variantId: string, quantity: number) {
    const product = await this.products.findOne(productId);
    if (!product) throw new NotFoundException('Product not found');
    const variants = product.variants ?? [];
    if (!!variants.length !== !!variantId) throw new BadRequestException('Choose a valid product variant');
    const stock = variantId ? variants.find((v) => v.id === variantId)?.stock : product.stock;
    if (stock === undefined) throw new NotFoundException('Variant not found');
    if (quantity > stock) throw new BadRequestException(`Only ${stock} in stock`);
  }
}
