// src/modules/oss/oss.module.ts
import { Module } from '@nestjs/common';
import { OssService } from './oss.service';
import { StsService } from './sts.service';
import { OssController } from './oss.controller';

@Module({
  providers: [StsService, OssService],
  controllers: [OssController],
  exports: [OssService],
})
export class OssModule {}
