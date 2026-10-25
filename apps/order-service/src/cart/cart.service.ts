import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductClient } from '../product/product.client.js';
import { AddCartItemDto } from './dto/cart.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly products: ProductClient,
  ) {}

  // Giỏ kèm thông tin sản phẩm hiện tại (product = null nếu sản phẩm đã bị xoá)
  async get(userId: string) {
    const items = await this.prisma.cartItem.findMany({
      where: { cart: { userId } },
      orderBy: { createdAt: 'asc' },
      select: { productId: true, quantity: true },
    });
    const products = await Promise.all(items.map((item) => this.products.findOne(item.productId)));
    return { items: items.map((item, i) => ({ ...item, product: products[i] })) };
  }

  async addItem(userId: string, { productId, quantity }: AddCartItemDto) {
    const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    const existing = await this.prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
    await this.checkStock(productId, quantity + (existing?.quantity ?? 0));

    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: { increment: quantity } },
    });
    return this.get(userId);
  }

  async updateItem(userId: string, productId: string, quantity: number) {
    await this.checkStock(productId, quantity);
    const { count } = await this.prisma.cartItem.updateMany({ where: { productId, cart: { userId } }, data: { quantity } });
    if (!count) throw new NotFoundException('Item not in cart');
    return this.get(userId);
  }

  async removeItem(userId: string, productId: string) {
    const { count } = await this.prisma.cartItem.deleteMany({ where: { productId, cart: { userId } } });
    if (!count) throw new NotFoundException('Item not in cart');
  }

  async clear(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { cart: { userId } } });
  }

  private async checkStock(productId: string, quantity: number) {
    const product = await this.products.findOne(productId);
    if (!product) throw new NotFoundException('Product not found');
    if (quantity > product.stock) throw new BadRequestException(`Only ${product.stock} in stock`);
  }
}
