import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiDto, AiProfileDto } from './dto/ai.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @ApiOperation({ summary: '聊天' })
  chat(@Body() dto: AiDto) {
    return this.aiService.chatStram(dto.userId, dto.sessionId, dto.content);
  }

  //获取用户画像
  @Post('profile')
  @ApiOperation({ summary: '获取用户画像' })
  getProfile(@Body() dto: AiProfileDto) {
    return this.aiService.getUserProfile(dto.userId);
  }
}
