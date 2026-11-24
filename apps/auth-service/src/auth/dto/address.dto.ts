import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

// Dùng cho cả tạo và sửa (PUT: gửi đủ field)
export class AddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName!: string;

  // SĐT VN: 0xxxxxxxxx hoặc +84xxxxxxxxx
  @Matches(/^(0|\+84)\d{9}$/, { message: 'phone must be a valid Vietnamese phone number' })
  phone!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  province!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  district!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  ward!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  street!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
