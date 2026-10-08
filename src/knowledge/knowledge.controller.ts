import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { KnowledgeService } from './knowledge.service';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  addKnowledgeDto,
  KnowledgeDto,
  KnowledgeImageDto,
  KnowledgeSearchDto,
  searchKnowledgeDto,
  ImageDto,
} from './dto/knowledge.dto';

@ApiTags('知识库')
@Controller('knowledge')
export class knowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Post('uploadtext')
  @ApiOperation({ summary: '上传知识' })
  uploadtext(@Body() dto: KnowledgeDto) {
    return this.knowledgeService.uploadText(dto.content, dto.title);
  }

  @Post('uploadfile')
  @UseInterceptors(FileInterceptor('file')) // 'file' 是前端表单字段名
  @ApiOperation({ summary: '上传知识文档' })
  // 👇 关键：告诉 Swagger 这是一个 form-data 请求
  @ApiConsumes('multipart/form-data')
  // 👇 关键：定义请求体包含一个名为 'file' 的二进制文件字段
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary', // 指定这是文件上传
        },
      },
    },
  })
  async uploadfile(@UploadedFile() file: any) {
    const originalName = Buffer.from(file.originalname, 'latin1').toString(
      'utf8',
    );
    console.log('file111', file);
    const res = await this.knowledgeService.extractText(file);
    console.log('res11', res, 'origin111', file.originalname);
    return this.knowledgeService.uploadText(res, originalName);
  }

  @Post('totext')
  @UseInterceptors(FileInterceptor('file')) // 'file' 是前端表单字段名
  @ApiOperation({ summary: '上传知识文档' })
  // 👇 关键：告诉 Swagger 这是一个 form-data 请求
  @ApiConsumes('multipart/form-data')
  // 👇 关键：定义请求体包含一个名为 'file' 的二进制文件字段
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary', // 指定这是文件上传
        },
      },
    },
  })
  async test(@UploadedFile() file: any, @Body() dto: any) {
    console.log('===  handler 被调用了 ===');
    console.log('file', file, 'dto', dto.sss);
    const originalName = Buffer.from(file.originalname, 'latin1').toString(
      'utf8',
    );
    console.log('file', file, originalName);
    const res = await this.knowledgeService.extractText(file);
    return res;
  }

  @Post('search')
  @ApiOperation({ summary: '搜索知识' })
  search(@Body() dto: KnowledgeSearchDto) {
    return this.knowledgeService.search(dto.query);
  }

  @Post('uploadimage')
  @ApiOperation({ summary: '上传图片至向量库' })
  async uploadimage(@Body() dto: KnowledgeImageDto) {
    return this.knowledgeService.uploadImage(dto.imageUrl, dto.description);
  }

  @Post('addknowledge')
  @ApiOperation({ summary: '添加知识到对象存储' })
  async addknowledge(@Body() dto: addKnowledgeDto) {
    return this.knowledgeService.addKnowledge(
      dto.productName,
      dto.productId,
      dto.category,
      dto.fileType,
      dto.description || '',
      dto.storagePath,
    );
  }

  @Post('searchKnowledge')
  @ApiOperation({ summary: '搜索数据库知识表' })
  async searchKnowledge(@Body() dto: searchKnowledgeDto) {
    return this.knowledgeService.searchKnowledge(
      dto.productId,
      dto.category,
      dto.fileType,
    );
  }

  @Post('searchImage')
  @ApiOperation({ summary: '搜索图片' })
  async searchImage(@Body() dto: ImageDto) {
    return this.knowledgeService.mergeEmbedding(dto.description, dto.imageUrl);
  }
}
