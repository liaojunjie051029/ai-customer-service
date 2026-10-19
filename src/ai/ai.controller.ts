import {
  Body,
  Controller,
  Get,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { AiService } from './ai.service';
import {
  AiDto,
  AiProfileDto,
  AiStreamDto,
  chat,
  getProductSeriesDto,
} from './dto/ai.dto';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import express from 'express';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('productSeries')
  @ApiOperation({ summary: '获取产品的需求书' })
  getProductSeries(
    @Body() dto: getProductSeriesDto,
    @Res() res: express.Response,
  ) {
    console.log('dto', dto);
    // 手动设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    const observable = this.aiService.getProductSeriesStream(dto.categoryId);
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

  @Post('checkXlsx')
  @UseInterceptors(FileInterceptor('file')) // 'file' 是前端表单字段名
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '校验需求书' })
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
  checkXlsx(
    @UploadedFile() file: any,
    @Body() dto: any,
    @Res() res: express.Response,
  ) {
    // return await this.aiService.checkXlsxStream(
    //   dto.categoryId,
    //   // dto.chatcontent,
    //   // dto.sessionId,
    //   // dto.userId,
    //   file,
    //   // dto.question
    // );
    // 手动设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const observable = this.aiService.checkXlsxStream(
      dto.categoryId,
      dto.sessionId,
      dto.userId,
      file,
      dto.chatcontent,
      dto.question,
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
