// src/queue/queue.service.ts
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';

@Injectable()
export class QueueService {
  constructor(
    @InjectQueue('message-queue') private readonly messageQueue: Queue,
  ) {}

  async addMessage(data: string): Promise<void> {
    // 添加任务到队列
    await this.messageQueue.add(
      'process-message', // 任务名称
      { text: data },
      {
        attempts: 3, // 失败重试次数
        backoff: 5000, // 重试间隔 5 秒
        removeOnComplete: true, // 完成后删除任务
      },
    );
  }
}
