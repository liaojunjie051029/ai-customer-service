import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UserModule } from './user/user.module';
import { AdminModule } from './admin/admin.module';
import { ReportModule } from './report/report.module';
import { ChatModule } from './chat/chat.module';
import { AuthModule } from './auth/auth.module';
import { KnowledgeModule } from './knowledge/knowledge.module';
import { AiModule } from './ai/ai.module';
import { RedisModule } from './redis/redis.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { OssModule } from './oss/oss.module';
import { join } from 'path';

console.log(process.cwd());

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      // serveRoot: '/static',
    }),
    ConfigModule.forRoot({ isGlobal: true }),
    RedisModule,
    KnowledgeModule,
    PrismaModule,
    UserModule,
    AdminModule,
    ReportModule,
    ChatModule,
    AuthModule,
    AiModule,
    OssModule,
  ],
})
export class AppModule {}
