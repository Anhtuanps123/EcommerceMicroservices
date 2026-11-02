import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsUUID } from 'class-validator';

// ?ids=a,b,c (tối đa 100)
export class UsersQueryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
  @IsUUID('all', { each: true })
  @ArrayMaxSize(100)
  ids!: string[];
}
