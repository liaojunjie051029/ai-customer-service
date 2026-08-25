import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class urlDto {
  @ApiProperty({
    description: '文件路径',
    example: 'test.png',
  })
  @IsString()
  filePath!: string;
}
