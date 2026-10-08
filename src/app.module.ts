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
import { LoggerModule } from 'nestjs-pino';
import { OssModule } from './oss/oss.module';
import { ProductModule } from './product/product.module';
import { join } from 'path';
import { QueueModule } from './queue/queue.module';
import { AppController } from './app.controller';

console.log(process.cwd());

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      // serveRoot: '/static',
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV === 'production'
            ? {
                targets: [
                  // 输出到控制台
                  { target: 'pino/file', options: { destination: 1 } },
                  // 输出到文件
                  {
                    target: 'pino/file',
                    options: { destination: 'logs/app.log' },
                  },
                ],
              }
            : {
                target: 'pino-pretty',
                options: { colorize: true, translateTime: 'SYS:standard' },
              },
      },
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
    QueueModule, // 导入独立队列模块
    ProductModule, // 导入产品模块
  ],
  controllers: [AppController],
})
export class AppModule {}
