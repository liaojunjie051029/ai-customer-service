import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { KnowledgeService } from './knowledge.service';
import { KnowledgeDto, KnowledgeSearchDto } from './dto/knowledge.dto';

@ApiTags('知识库')
@Controller('knowledge')
export class knowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Post('upload')
  @ApiOperation({ summary: '上传知识' })
  upload(@Body() dto: KnowledgeDto) {
    return this.knowledgeService.uploadText(dto.content, dto.title);
  }

  @Post('search')
  @ApiOperation({ summary: '搜索知识' })
  search(@Body() dto: KnowledgeSearchDto) {
    return this.knowledgeService.search(dto.query);
  }
}
