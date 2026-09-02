# ==================== 阶段 1：依赖安装 ====================
# 使用多阶段构建优化缓存和安全性

# 基础镜像：Node.js 22 Alpine（轻量级）
FROM node:22-alpine AS deps

# 安装 pnpm（指定版本以确保一致性）
RUN corepack enable && corepack prepare pnpm@latest --activate

# 设置工作目录
WORKDIR /app

# 创建非root用户（安全最佳实践）
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001 -G nodejs

# 复制依赖文件（利用Docker缓存层）
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 安装生产依赖（跳过脚本以提高安全性）
RUN pnpm install --frozen-lockfile --prod --ignore-scripts && \
    # 清理缓存以减小镜像大小
    pnpm store prune

# ==================== 阶段 2：构建 ====================
FROM node:22-alpine AS builder

# 安装 pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# 设置工作目录
WORKDIR /app

# 设置临时 DATABASE_URL（prisma generate 需要）
ENV DATABASE_URL="postgresql://postgres:password@localhost:5432/temp"

# 复制依赖文件
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 安装所有依赖（包括开发依赖）
RUN pnpm install --frozen-lockfile --ignore-scripts

# 复制源代码和配置文件
COPY src ./src
COPY prisma ./prisma
COPY public ./public
COPY tsconfig.json tsconfig.build.json nest-cli.json ./

# 生成 Prisma Client
RUN npx prisma generate

# 编译 TypeScript
RUN pnpm build

# 验证构建输出
RUN ls -la /app/dist && \
    test -f /app/dist/main.js && \
    echo "✅ Build successful"

# ==================== 阶段 3：生产镜像 ====================
FROM node:22-alpine AS runner

# 安装必要的运行时依赖
RUN apk add --no-cache \
    # 用于健康检查
    curl \
    # 用于Prisma
    openssl \
    # 用于日志处理
    tini

# 安装 pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# 设置工作目录
WORKDIR /app

# 创建非root用户（与builder阶段一致）
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001 -G nodejs

# 创建必要的目录
RUN mkdir -p /app/logs /app/public && \
    chown -R nestjs:nodejs /app

# 从依赖阶段复制生产依赖
COPY --from=deps --chown=nestjs:nodejs /app/node_modules ./node_modules

# 从构建阶段复制编译后的文件
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/public ./public
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./

# 设置环境变量
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

# 暴露端口
EXPOSE 3000

# 健康检查（每30秒检查一次，超时10秒，3次失败后标记为不健康）
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# 切换到非root用户
USER nestjs

# 使用tini作为PID 1进程（正确处理信号）
ENTRYPOINT ["tini", "--"]

# 启动命令
CMD ["node", "dist/main.js"]
