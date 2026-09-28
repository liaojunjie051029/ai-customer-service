// src/app.controller.ts
import { Controller, Get, Query } from '@nestjs/common';
import { QueueService } from './queue/queue.service';

@Controller()
export class AppController {
  constructor(private readonly queueService: QueueService) {}

  @Get('send')
  async send(@Query('msg') msg: string) {
    if (!msg) msg = 'Hello MQ!';
    await this.queueService.addMessage(msg);
    return { status: '任务已加入队列', message: msg };
  }
}
