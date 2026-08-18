import { Body, Controller, Post, Res } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiDto, AiProfileDto, AiStreamDto, chat } from './dto/ai.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import express from 'express';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @ApiOperation({ summary: '聊天' })
  chat(@Body() dto: chat) {
    return this.aiService.chat(dto.content);
  }

  //获取用户画像
  @Post('profile')
  @ApiOperation({ summary: '获取用户画像' })
  getProfile(@Body() dto: AiProfileDto) {
    return this.aiService.getUserProfile(dto.userId);
  }

  // 流式聊天
  @Post('stream')
  @ApiOperation({ summary: '流式聊天' })
  stream(@Body() dto: AiDto, @Res() res: express.Response) {
    // 手动设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    const observable = this.aiService.chatStram(
      dto.userId,
      dto.sessionId,
      dto.content,
    );
    interface StreamEvent {
      data: string;
    }

    const subscriber = {
      next: (event: StreamEvent) => {
        res.write(`data: ${event.data}\n\n`);
      },
      error: (err: any) => {
        console.error(err);
        res.status(500).end();
      },
      complete: () => {
        res.end();
      },
    };

    observable.subscribe(subscriber);
  }

  @Post('inputWithPicture')
  @ApiOperation({ summary: '输入图片' })
  inputWithPicture(@Body() dto: AiStreamDto, @Res() res: express.Response) {
    // 手动设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const observable = this.aiService.inputWithPictureStream(
      dto.userId,
      dto.sessionId,
      dto.content,
      dto.imageUrl,
    );
    interface StreamEvent {
      data: string;
    }

    const subscriber = {
      next: (event: StreamEvent) => {
        res.write(`data: ${event.data}\n\n`);
      },
      error: (err: any) => {
        console.error(err);
        res.status(500).end();
      },
      complete: () => {
        res.end();
      },
    };

    observable.subscribe(subscriber);
  }
}
