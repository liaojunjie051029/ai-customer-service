import { IsString, IsOptional, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateReportDto {
  @ApiProperty({ example: 'user-uuid-here' })
  @IsString()
  userId!: string;

  @ApiProperty({ example: '客户对A产品感兴趣', required: false })
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiProperty({ example: { want: '便宜', need: '功能全面' }, required: false })
  @IsOptional()
  needs?: any;

  @ApiProperty({
    example: { sensitivity: 'high', preference: 'quality' },
    required: false,
  })
  @IsOptional()
  psychology?: any;

  @ApiProperty({
    example: 'high',
    enum: ['high', 'medium', 'low'],
    required: false,
  })
  @IsOptional()
  @IsString()
  interestLevel?: string;

  @ApiProperty({ example: ['产品A', '产品B'], required: false })
  @IsOptional()
  recommendProducts?: any;

  @ApiProperty({ example: 75, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  score?: number;
}
