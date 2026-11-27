import 'dotenv/config'; //这个要放第一行，因为它会读取.env文件并设置环境变量，必须在其他模块之前执行
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import * as fs from 'fs';
// import { getMemoryInfo } from './utils/OOMmonitor';
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true, // 缓冲日志，启动完成后再输出
  });
  app.useLogger(app.get(Logger)); // 使用 Pino 作为日志器
  // const logger = new Logger('OOMmonitor');
  // 2. 全局自动校验请求参数，过滤前端非法多余字段，防脏数据、防越权
  //   想要校验生效，必须先安装包：
  // pnpm install class-validator class-transformer
  app.useGlobalPipes(
    new ValidationPipe({
      // transform: true, //开启 DTO 转换，让请求数据能够转换为 DTO 类实例，并应用相应的字段转换规则。
      whitelist: true, //删除 DTO 中没有校验装饰器声明的额外属性。
      // forbidNonWhitelisted: true, //如果用户传入额外属性，不是简单删除，而是直接返回校验错误。
    }),
  );
  // 1. 开启跨域，前端能正常调接口
  app.enableCors();
  // 内存监控
  setInterval(() => {
    // const m = getMemoryInfo();
    // logger.log(`内存 RSS:${m.rss}MB heapUsed:${m.heapUsed}MB`);
  }, 8000);
  // 静态文件服务
  // app.useStaticAssets(path.join(__dirname, '..', 'public'));
  // 生产推荐：只允许指定域名访问，更安全
  // app.enableCors({
  //   origin: ["https://你的前端域名"],
  //   credentials: true
  // });

  const config = new DocumentBuilder()
    .setTitle('AI 客服 Agent API')
    .setDescription('智能客服系统接口文档')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  // ✨ 写入 openapi.json 文件（方便前端使用）
  fs.writeFileSync('./openapi.json', JSON.stringify(document, null, 2));
  console.log('✅ OpenAPI 规范已导出至 openapi.json');

  await app.listen(3000);
  console.log('服务启动: http://localhost:3000');
  console.log('API 文档: http://localhost:3000/api-docs');
}
bootstrap();
