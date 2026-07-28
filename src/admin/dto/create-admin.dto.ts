import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsIn,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAdminDto {
  @ApiProperty({ example: 'admin@company.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'admin123' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiProperty({ example: '管理员' })
  @IsString()
  name!: string;

  @ApiProperty({
    example: 'admin',
    enum: ['admin', 'superadmin'],
    required: false,
  })
  @IsOptional()
  @IsIn(['admin', 'superadmin'])
  role?: string;
}
