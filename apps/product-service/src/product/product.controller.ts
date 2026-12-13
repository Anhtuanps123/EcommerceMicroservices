import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { Roles } from '../auth/roles.guard.js';
import { CreateProductDto, ListProductsQuery, RecommendQuery, UpdateProductDto } from './dto/product.dto.js';
import { ProductService } from './product.service.js';

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  findAll(@Query() query: ListProductsQuery) {
    return this.productService.findAll(query);
  }

  // Khai báo trước :id (ParseUUIDPipe)
  @Get('recommendations')
  recommend(@Query() { ids, limit }: RecommendQuery) {
    return this.productService.recommend(ids, limit);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productService.findOne(id);
  }

  @Post()
  @Roles('SELLER', 'ADMIN')
  create(@Body() dto: CreateProductDto, @Req() req: { user: JwtPayload }) {
    return this.productService.create(dto, req.user);
  }

  @Patch(':id')
  @Roles('SELLER', 'ADMIN')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto, @Req() req: { user: JwtPayload }) {
    return this.productService.update(id, dto, req.user);
  }

  @Delete(':id')
  @Roles('SELLER', 'ADMIN')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.productService.remove(id, req.user);
  }
}
