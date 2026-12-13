import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, IsUUID, Max, Min, ValidateNested } from 'class-validator';

export class UpdateCartItemDto {
  @IsInt()
  @Min(1)
  @Max(1000)
  quantity: number;
}

export class AddCartItemDto extends UpdateCartItemDto {
  @IsUUID()
  productId: string;

  @IsOptional() @IsUUID()
  variantId?: string;
}

export class CartItemKeyDto {
  @IsUUID()
  productId: string;

  @IsOptional() @IsUUID()
  variantId?: string;
}

// items bỏ trống → áp cho cả giỏ (chọn tất cả / bỏ chọn tất cả)
export class SelectCartItemsDto {
  @IsBoolean()
  selected: boolean;

  @IsOptional() @IsArray() @ArrayMaxSize(200) @ValidateNested({ each: true }) @Type(() => CartItemKeyDto)
  items?: CartItemKeyDto[];
}

// Giỏ khách (10.12): tối đa 30 dòng
export class MergeCartDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => AddCartItemDto)
  items: AddCartItemDto[];
}
