# Dockerfile 生成说明

本文件对应根目录的 `dockerfile`，依据当前项目的 NestJS、pnpm、Prisma 7 和实际构建产物生成。本次不修改业务源码。

## 使用方式

```bash
docker build --pull -f dockerfile -t ai-customer-service:prod .
docker run --rm --name ai-customer-app \
  -p 3000:3000 \
  --env-file .env \
  ai-customer-service:prod
```

现有 `docker-compose.yml` 已使用根目录 `dockerfile`，无需改 Compose 的 Dockerfile 路径。

## 方案特点

- 多阶段构建，依赖、编译和运行环境分离。
- Corepack 固定 pnpm `11.19.0`，使用 `pnpm-lock.yaml` 安装。
- 使用 BuildKit 缓存 pnpm 下载，不把 pnpm store 带入最终镜像。
- 构建阶段执行 `prisma generate`、`pnpm build` 和 `pnpm prune --prod`。
- 运行镜像不包含 pnpm、编译器、TypeScript 源码、测试和开发依赖。
- 使用非 root 用户 `appuser`（UID 10001）运行。
- 使用 `tini` 处理 PID 1 信号，并保留 bcrypt/Prisma 所需运行库。
- 只复制 `dist/src`、生产依赖和 `public` 静态资源。
- 删除运行时不需要的声明文件、source map 和增量编译缓存。

## 与当前项目的适配

- 当前构建产物入口是 `dist/src/main.js`，Dockerfile 已使用该路径。
- `src/main.ts` 硬编码监听 `3000`，所以容器暴露 `3000`。
- 应用启动时写入 `/app/openapi.json`，镜像已预创建并授权该文件。
- 生产日志写入 `/app/logs/app.log`，镜像已创建可写的 `/app/logs` 目录。
- 当前健康检查使用 `/api-docs`，项目没有 `/health` 路由。
- 构建阶段的 `DATABASE_URL` 只是 Prisma generate 的占位值，不会连接真实数据库。
- 真实数据库、Redis、Qdrant、LLM 和 OSS 配置必须通过运行时环境注入。

## Prisma 迁移

Dockerfile 只负责生成 Prisma Client，不在应用启动时自动迁移。部署前应在能访问目标 PostgreSQL 的环境中单独执行：

```bash
pnpm exec prisma migrate deploy
```

不要把真实密钥放进 Dockerfile 的 `ARG` 或 `ENV`，也不要将 `.env` 复制到镜像。

## 推荐的 `.dockerignore` 补充

当前 `.dockerignore` 已排除 `node_modules`、`dist`、`.env` 等内容。若要进一步减少构建上下文，可人工审阅后补充：

```dockerignore
coverage
logs
.env.*
test
docker-optimized
*.md
openapi.json
```

## 验证

```bash
# 查看容器健康状态
docker inspect --format='{{json .State.Health}}' ai-customer-app

# 检查 API 文档
curl http://127.0.0.1:3000/api-docs

# 查看镜像大小
docker image inspect ai-customer-service:prod --format='{{.Size}}'
```

当前工作区已完成静态检查；实际 `docker build` 需要先启动 Docker Desktop 的 Linux engine。
