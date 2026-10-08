import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { KnowledgeModule } from 'src/knowledge/knowledge.module';
import { ProductModule } from 'src/product/product.module';
import { OssModule } from 'src/oss/oss.module';
@Module({
  imports: [KnowledgeModule, ProductModule, OssModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService], // 导出给其他模块用
})
export class AiModule {}
