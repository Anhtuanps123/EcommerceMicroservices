import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, IsUrl, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';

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

  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive()
  price!: number;

  @IsInt() @Min(0)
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
  price!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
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

export class UpdateProductDto extends PartialType(CreateProductDto) {}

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
}
