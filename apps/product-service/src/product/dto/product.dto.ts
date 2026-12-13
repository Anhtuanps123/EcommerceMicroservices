import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, IsUrl, IsUUID, Max, MaxLength, Min, ValidateIf, ValidateNested } from 'class-validator';

// Giới hạn theo Decimal(12,2) và PostgreSQL Int
const MAX_PRICE = 9_999_999_999.99;
const MAX_STOCK = 2_147_483_647;

export class VariantGroupDto {
  @IsString() @IsNotEmpty() @MaxLength(50)
  name!: string;

  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsString({ each: true })
  options!: string[];
}

export class ProductVariantDto {
  @IsString() @IsNotEmpty() @MaxLength(50)
  option1!: string;

  @IsOptional() @IsString() @MaxLength(50)
  option2?: string;

  @IsString() @IsNotEmpty() @MaxLength(100)
  sku!: string;

  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(MAX_PRICE)
  price!: number;

  // 10.20: giá gốc > price, null / bỏ trống = không giảm
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(MAX_PRICE)
  originalPrice?: number | null;

  @IsInt() @Min(0) @Max(MAX_STOCK)
  stock!: number;
}

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_PRICE)
  price!: number;

  // 10.20: giá gốc > price, null = bỏ giá gốc
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(MAX_PRICE)
  originalPrice?: number | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_STOCK)
  stock?: number;

  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(9) @IsString({ each: true })
  images?: string[];

  @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(2) @ValidateNested({ each: true }) @Type(() => VariantGroupDto)
  variantGroups?: VariantGroupDto[];

  @IsOptional() @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => ProductVariantDto)
  variants?: ProductVariantDto[];

  // null → bỏ category
  @IsOptional()
  @IsUUID()
  categoryId?: string | null;
}

// name / price / stock: được bỏ qua nhưng không nhận null
export class UpdateProductDto extends PartialType(OmitType(CreateProductDto, ['name', 'price', 'stock'] as const)) {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_PRICE)
  price?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_STOCK)
  stock?: number;
}

export const PRODUCT_SORTS = ['relevance', 'newest', 'best_selling', 'rating', 'price_asc', 'price_desc', 'discount'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];


const splitIds = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value);

export class ListProductsQuery {
  // 10.10: lấy nhiều sp theo id (xem gần đây của khách, mua kèm), "a,b,c"
  @IsOptional()
  @Transform(splitIds)
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  ids?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsUUID()
  sellerId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  // 10.20: chỉ sp đang giảm giá
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  onSale?: boolean;

  // Mặc định: có search → relevance, không → newest
  @IsOptional()
  @IsIn(PRODUCT_SORTS)
  sort?: ProductSort;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  minRating?: number;
}

// Gợi ý (10.10): ids = sp gốc (đã xem / đang xem / trong giỏ), trống → chỉ bán chạy
export class RecommendQuery {
  @IsOptional()
  @Transform(splitIds)
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID('all', { each: true })
  ids: string[] = [];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 12;
}
