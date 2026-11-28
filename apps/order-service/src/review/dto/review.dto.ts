import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUrl, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateReviewDto {
  @IsUUID()
  orderItemId: string;

  @IsInt() @Min(1) @Max(5)
  rating: number;

  @IsOptional() @IsString() @MaxLength(1000)
  content?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsUrl({ require_tld: false }, { each: true })
  images?: string[];

  @IsOptional() @IsBoolean()
  anonymous?: boolean;
}

export class ReplyReviewDto {
  @IsString() @MinLength(1) @MaxLength(1000)
  reply: string;
}

export class ReviewQuery {
  @IsOptional() @IsUUID()
  productId?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5)
  rating?: number;

  // Seller: lọc đã / chưa phản hồi
  @IsOptional() @IsIn(['true', 'false'])
  replied?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 10;
}
