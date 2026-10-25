import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CacheService } from '../cache/cache.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoryDto } from './dto/category.dto.js';

@Injectable()
export class CategoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  findAll() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  create(dto: CategoryDto) {
    return this.prisma.category.create({ data: dto }).catch(handleError);
  }

  // Product cache có kèm tên category → xoá cache khi sửa/xoá category
  async update(id: string, dto: CategoryDto) {
    const category = await this.prisma.category.update({ where: { id }, data: dto }).catch(handleError);
    await this.cache.invalidate();
    return category;
  }

  // Products of deleted category → categoryId = null (onDelete SetNull)
  async remove(id: string) {
    await this.prisma.category.delete({ where: { id } }).catch(handleError);
    await this.cache.invalidate();
  }
}

function handleError(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === 'P2002') throw new ConflictException('Category name already exists');
    if (e.code === 'P2025') throw new NotFoundException('Category not found');
  }
  throw e;
}
