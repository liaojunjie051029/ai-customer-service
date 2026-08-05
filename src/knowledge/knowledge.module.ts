import { Module } from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';
import { knowledgeController } from './knowledge.controller';

@Module({
  controllers: [knowledgeController],
  providers: [KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}
