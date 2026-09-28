// src/queue/queue.processor.ts
import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';

@Processor('message-queue') // 指定监听的队列名称
export class QueueProcessor {
  @Process('process-message') // 处理指定名称的任务
  async handleMessage(job: Job<{ text: string }>) {
    console.log(`开始处理消息: ${job.data.text}`);
    // 模拟耗时操作（如发送邮件、数据处理等）
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`消息处理完成: ${job.data.text}`);
  }
}
