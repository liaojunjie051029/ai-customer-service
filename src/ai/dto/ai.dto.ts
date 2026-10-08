import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class chat {
  @ApiProperty({
    description: '用户输入的文本',
    example: '你好',
  })
  @IsString()
  content!: string;
}

export class AiDto {
  @ApiProperty({
    description: '用户输入的文本',
    example: '你好',
  })
  @IsString()
  content!: string;

  @ApiProperty({
    description: '用户ID',
    example: '1',
  })
  @IsString()
  userId!: string;

  @ApiProperty({
    description: '会话ID',
    example: '1',
  })
  @IsString()
  sessionId!: string;
}

export class AiProfileDto {
  @ApiProperty({
    description: '用户ID',
    example: '1',
  })
  @IsString()
  userId!: string;
}

export class AiStreamDto {
  @ApiProperty({
    description: '用户输入的文本',
    example: '你好',
  })
  @IsString()
  content!: string;

  @ApiProperty({
    description: '用户ID',
    example: '1',
  })
  @IsString()
  userId!: string;

  @ApiProperty({
    description: '会话ID',
    example: '1',
  })
  @IsString()
  sessionId!: string;

  @ApiProperty({
    description: '图片URL',
    example: 'https://example.com/image.png',
  })
  @IsString()
  imageUrl!: string;
}

export class getProductSeriesDto {
  @IsString()
  @IsNotEmpty()
  categoryId!: string;
}
