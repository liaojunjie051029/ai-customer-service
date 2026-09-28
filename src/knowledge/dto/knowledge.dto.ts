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

export class KnowledgeImageDto {
  @ApiProperty({ example: '这是一个知识库的标题' })
  @IsString()
  description!: string;

  @ApiProperty({ example: 'https://example.com/image.png' })
  @IsString()
  imageUrl!: string;
}

export class addKnowledgeDto {
  @ApiProperty({ example: '这是一个产品的名称' })
  @IsString()
  productName!: string;

  @ApiProperty({ example: '这是一个产品编号' })
  @IsString()
  productId!: string;

  @ApiProperty({ example: '这是一个分类的名称' })
  @IsString()
  category!: string;

  @ApiProperty({ example: '这是一个文件的类型' })
  @IsString()
  fileType!: string;

  @ApiProperty({ example: '这是一个文件的描述' })
  @IsString()
  description?: string;

  @ApiProperty({ example: '这是一个文件的存储路径' })
  @IsString()
  storagePath!: string;
}

export class searchKnowledgeDto {
  @ApiProperty({ example: '这是一个产品的名称' })
  @IsString()
  productId!: string;

  @ApiProperty({ example: '这是一个分类的名称' })
  @IsString()
  category!: string;

  @ApiProperty({ example: '这是一个文件的类型' })
  @IsString()
  fileType!: string;
}

export class ImageDto {
  @ApiProperty({ example: '这是一个知识库的标题' })
  @IsString()
  description!: string;

  @ApiProperty({ example: 'https://example.com/image.png' })
  @IsString()
  imageUrl!: string;
}
