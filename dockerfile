# 使用 Node 22 Alpine 作为构建和运行的基础镜像。
# Alpine 镜像比较小，但环境比较精简。
FROM node:22-alpine AS base

# 设置容器内部的项目工作目录。
# 后续的相对路径都会以 /app 为基础。
WORKDIR /app

# 安装构建项目依赖可能需要的系统软件。
# python3、make、g++ 主要用于编译 bcrypt 等 Node 原生模块。
# openssl 可能被 Prisma 或其他依赖使用。
# corepack enable 用来启用 Corepack。
# corepack prepare 用来指定 pnpm 版本。
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    openssl \
    && corepack enable \
    && corepack prepare pnpm@11.19.0 --activate

# 只复制依赖清单，不复制源代码。
# 这样源代码修改时，Docker 仍然可以复用依赖安装层。
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 根据 package.json 和 pnpm-lock.yaml 安装项目依赖。
# 因为没有使用 --prod，所以开发依赖也会安装。
# 后面的构建阶段需要 TypeScript、Nest CLI、Prisma CLI 等开发依赖。
RUN pnpm install --frozen-lockfile


# 创建数据库迁移阶段。
# 这个阶段继承 base 中的 Node、pnpm、工作目录和 node_modules。
FROM base AS migrator

# 把 Prisma 配置文件复制到 /app/prisma.config.ts。
# Prisma 执行迁移时会读取这个配置文件。
COPY prisma.config.ts ./

# 把本地 prisma 文件夹复制到 /app/prisma。
# 其中通常包含 schema.prisma 和 migrations 目录。
COPY prisma ./prisma

# 容器启动时执行生产环境数据库迁移。
# 这个命令会连接 DATABASE_URL 指向的 PostgreSQL，
# 执行还没有执行过的 migration.sql。
# 它不会在镜像构建时执行，也不会把表创建在这个迁移容器里。
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]


# 创建项目构建阶段。
# 这个阶段和 migrator 都是基于 base 的独立阶段。
FROM base AS builder

# 只给 Prisma generate 使用的占位数据库连接串。
# Prisma 配置需要读取 DATABASE_URL，但 generate 通常不会连接真实数据库。
# 服务器上的真实 DATABASE_URL 应该在容器运行时通过 .env 注入。
ENV DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/build?schema=public"

# 复制 TypeScript、Nest 和构建配置文件到 /app。
COPY prisma.config.ts tsconfig.json tsconfig.build.json nest-cli.json ./

# 复制 Prisma schema 和迁移目录到 /app/prisma。
# prisma generate 需要读取 schema.prisma。
COPY prisma ./prisma

# 复制后端 TypeScript 源代码到 /app/src。
COPY src ./src

# 复制静态资源到 /app/public。
# 当前项目使用 ServeStaticModule 读取这个目录，
# 所以如果生产环境需要访问 HTML，就必须保留它。
COPY public ./public

# 依次执行构建相关命令。
# 第一条命令生成 Prisma Client，不会创建数据库表。
# 第二条命令执行 nest build，把 TypeScript 编译成 JavaScript。
# 第三条命令只检查 dist/src/main.js 是否存在，不会启动应用。
# 第四条命令删除开发依赖，只保留生产依赖。
RUN pnpm exec prisma generate \
    && pnpm build \
    && test -f /app/dist/src/main.js \
    && pnpm prune --prod

# 删除 dist/src 中不是 .js 结尾的文件。
# 例如 .d.ts、.js.map 等文件会被删除。
# 所有 .js 文件会被保留。
RUN find /app/dist/src -type f ! -name '*.js' -delete


# 创建最终应用运行阶段。
# 这是一个全新的干净 Node 镜像，不会自动继承 builder 的文件。
FROM node:22-alpine AS runner

# 安装运行时需要的软件。
# libstdc++ 给已经编译好的原生模块提供运行时支持。
# openssl 给 Prisma 或其他依赖提供 OpenSSL 支持。
# tini 负责转发停止信号和回收子进程。
RUN apk add --no-cache \
    libstdc++ \
    openssl \
    tini

# 设置最终容器的工作目录。
WORKDIR /app

# 创建日志目录。
# touch 创建一个空的 openapi.json 文件。
# chown 把 /app 下的文件和目录交给 node 用户管理，
# 这样后面的非 root 应用可以写日志和 openapi.json。
RUN mkdir -p /app/logs \
    && touch /app/openapi.json \
    && chown -R node:node /app

# 从 builder 阶段复制已经安装并裁剪后的生产依赖。
# --from=builder 表示来源是 builder 阶段，而不是本地项目目录。
# --chown=node:node 表示复制后文件属于 node 用户。
COPY --from=builder --chown=node:node /app/node_modules ./node_modules

# 从 builder 阶段复制编译后的 JavaScript 文件。
COPY --from=builder --chown=node:node /app/dist/src ./dist/src

# 从 builder 阶段复制生产环境需要的静态文件。
COPY --from=builder --chown=node:node /app/public ./public

# 设置生产环境变量。
# 应用可以通过 process.env.NODE_ENV 读取这个变量。
ENV NODE_ENV=production

# 声明应用预计在容器内部使用 3000 端口。
# EXPOSE 不会自动发布宿主机端口，也不会让应用自动监听 3000。
EXPOSE 3000

# 使用 Node 官方镜像自带的普通 node 用户运行应用。
# 这样应用不会拥有 root 权限，安全性更高。
USER node

# 每 30 秒请求一次 /api-docs。
# 如果请求成功，退出码为 0，Docker 认为容器健康。
# 如果请求失败，退出码为 1。
# 容器启动后先等待 60 秒，连续失败 5 次后才标记为 unhealthy。
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 \
    CMD node -e "fetch('http://127.0.0.1:3000/api-docs').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# 容器停止时向主进程发送 SIGTERM，
# 给应用机会关闭数据库连接、Redis 连接并进行优雅退出。
STOPSIGNAL SIGTERM

# 让 tini 作为容器的第一个进程。
# 它会把 Docker 的信号转发给 Node，并回收子进程。
ENTRYPOINT ["tini", "--"]

# 容器启动时默认执行：
# tini -- node dist/src/main.js
CMD ["node", "dist/src/main.js"]

#migrator 阶段：执行数据库迁移，完成后退出
#builder 阶段：生成代码、编译项目，不负责长期运行
#runner 阶段：启动最终的 Node 应用，持续运行