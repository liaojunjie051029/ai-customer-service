import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { KnowledgeModule } from 'src/knowledge/knowledge.module';
@Module({
  imports: [KnowledgeModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService], // 导出给其他模块用
})
export class AiModule {}
