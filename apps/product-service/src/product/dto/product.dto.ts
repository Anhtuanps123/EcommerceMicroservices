import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, IsUrl, IsUUID, Max, MaxLength, Min, ValidateIf, ValidateNested } from 'class-validator';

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

export class ListProductsQuery {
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

  @IsOptional()
  @IsIn(['newest', 'price_asc', 'price_desc'])
  sort?: 'newest' | 'price_asc' | 'price_desc';
}
