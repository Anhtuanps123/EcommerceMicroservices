import { IsIn } from 'class-validator';
import type { Role } from '@ecommerce/shared';

export class UpdateRoleDto {
  @IsIn(['BUYER', 'SELLER', 'ADMIN'])
  role!: Role;
}
