import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class KnowledgeDto {
  @ApiProperty({ example: '这是一个知识库的标题' })
  @IsString()
  title!: string;

  @ApiProperty({ example: '这是一个知识库的内容' })
  @IsString()
  content!: string;
}

export class KnowledgeSearchDto {
  @ApiProperty({ example: '搜索的关键词' })
  @IsString()
  query!: string;
}
