# AI Customer Service Docker 部署文档

## 📋 目录
- [概述](#概述)
- [系统要求](#系统要求)
- [快速开始](#快速开始)
- [配置说明](#配置说明)
- [构建优化](#构建优化)
- [运行和部署](#运行和部署)
- [监控和健康检查](#监控和健康检查)
- [故障排除](#故障排除)
- [安全最佳实践](#安全最佳实践)
- [性能调优](#性能调优)

## 🎯 概述

本文档详细说明如何使用 Docker 部署 AI Customer Service 应用。项目基于 NestJS 框架，使用 Prisma ORM 连接 PostgreSQL 数据库，并集成 Redis 缓存和 Qdrant 向量数据库。

### 技术栈
- **运行时**: Node.js 22 (Alpine Linux)
- **包管理器**: pnpm
- **框架**: NestJS 11
- **数据库**: PostgreSQL 16 + Prisma ORM
- **缓存**: Redis 7
- **向量数据库**: Qdrant
- **容器化**: Docker 多阶段构建

## 💻 系统要求

### Docker 环境
- Docker Engine 20.10+
- Docker Compose 2.0+
- 至少 2GB 可用内存
- 至少 10GB 可用磁盘空间

### 本地开发（可选）
- Node.js 22+
- pnpm 8+
- PostgreSQL 16+
- Redis 7+

## 🚀 快速开始

### 1. 克隆项目
```bash
git clone <repository-url>
cd ai-customer-service
```

### 2. 配置环境变量
```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量
nano .env
```

### 3. 使用 Docker Compose 启动（推荐）
```bash
# 构建并启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f app

# 停止服务
docker-compose down
```

### 4. 单独构建 Docker 镜像
```bash
# 构建镜像
docker build -f docker-optimized/Dockerfile -t ai-customer-service:latest .

# 运行容器
docker run -d \
  --name ai-customer-app \
  -p 3000:3000 \
  --env-file .env \
  ai-customer-service:latest
```

## ⚙️ 配置说明

### 环境变量

| 变量名 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `DATABASE_URL` | PostgreSQL 连接字符串 | - | ✅ |
| `JWT_SECRET` | JWT 签名密钥 | - | ✅ |
| `OPENAI_API_KEY` | OpenAI API 密钥 | - | ✅ |
| `LLM_BASE_URL` | LLM 服务地址 | - | ✅ |
| `LLM_MODEL` | LLM 模型名称 | qwen3.7-plus | ✅ |
| `EMBEDDING_MODEL` | 嵌入模型名称 | qwen3.7-text-embedding | ✅ |
| `REDIS_HOST` | Redis 主机地址 | 127.0.0.1 | ✅ |
| `REDIS_PORT` | Redis 端口 | 6379 | ✅ |
| `OSS_ACCESS_KEY_ID` | OSS 访问密钥 ID | - | ✅ |
| `OSS_ACCESS_KEY_SECRET` | OSS 访问密钥 | - | ✅ |
| `OSS_BUCKET` | OSS 存储桶名称 | - | ✅ |
| `OSS_REGION` | OSS 区域 | - | ✅ |
| `PORT` | 应用监听端口 | 3000 | ❌ |
| `NODE_ENV` | 运行环境 | production | ❌ |

### 数据库配置
```bash
# PostgreSQL 连接字符串格式
DATABASE_URL="postgresql://username:password@host:port/database?schema=public"

# 示例（Docker Compose 环境）
DATABASE_URL="postgresql://postgres:postgres123@postgres:5432/ai_customer_service?schema=public"
```

### Redis 配置
```bash
REDIS_HOST=redis  # Docker Compose 服务名
REDIS_PORT=6379
```

### Qdrant 配置
```bash
QDRANT_HOST=qdrant  # Docker Compose 服务名
QDRANT_PORT=6333
```

## 🔧 构建优化

### 多阶段构建优势

新的 Dockerfile 采用三阶段构建：

1. **依赖阶段 (deps)**: 安装生产依赖
2. **构建阶段 (builder)**: 编译 TypeScript 和生成 Prisma Client
3. **运行阶段 (runner)**: 最小化生产镜像

### 缓存优化

```bash
# 使用 BuildKit 缓存挂载（Docker 18.09+）
DOCKER_BUILDKIT=1 docker build \
  --mount=type=cache,target=/app/node_modules \
  --mount=type=cache,target=/root/.pnpm-store \
  -f docker-optimized/Dockerfile \
  -t ai-customer-service:latest .
```

### 镜像大小对比

| 镜像 | 大小 | 说明 |
|------|------|------|
| 原始镜像 | ~1.2GB | 包含所有依赖和开发工具 |
| 优化镜像 | ~350MB | 仅包含生产依赖和运行时 |
| Alpine 基础 | ~180MB | 使用 Alpine Linux 基础镜像 |

## 🚀 运行和部署

### 生产环境部署

#### 1. 使用 Docker Compose（推荐）
```bash
# 生产环境配置
cat > docker-compose.prod.yml << EOF
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: docker-optimized/Dockerfile
    container_name: ai-customer-app-prod
    ports:
      - '3000:3000'
    environment:
      - NODE_ENV=production
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - QDRANT_HOST=qdrant
    env_file:
      - .env.production
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: always
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 30s

  postgres:
    image: postgres:16-alpine
    container_name: ai-customer-postgres-prod
    restart: always
    environment:
      POSTGRES_DB: ai_customer_service
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: ai-customer-redis-prod
    restart: always
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  qdrant:
    image: qdrant/qdrant:latest
    container_name: ai-customer-qdrant-prod
    restart: always
    volumes:
      - qdrant_data:/qdrant/storage
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:6333/healthz || exit 1"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
    driver: local
  redis_data:
    driver: local
  qdrant_data:
    driver: local
EOF

# 启动生产环境
docker-compose -f docker-compose.prod.yml up -d
```

#### 2. 使用 Docker Swarm
```bash
# 初始化 Swarm
docker swarm init

# 创建配置
docker config create app_env .env.production

# 创建服务
docker service create \
  --name ai-customer-service \
  --replicas 3 \
  --publish published=3000,target=3000 \
  --config src=app_env,target=/app/.env \
  --mount type=volume,source=app_logs,target=/app/logs \
  ai-customer-service:latest
```

#### 3. 使用 Kubernetes
```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ai-customer-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ai-customer-service
  template:
    metadata:
      labels:
        app: ai-customer-service
    spec:
      containers:
      - name: app
        image: ai-customer-service:latest
        ports:
        - containerPort: 3000
        envFrom:
        - configMapRef:
            name: app-config
        - secretRef:
            name: app-secrets
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

## 📊 监控和健康检查

### 健康检查端点

应用提供以下健康检查端点：

```bash
# 基础健康检查
curl http://localhost:3000/health

# 详细健康检查（包含依赖状态）
curl http://localhost:3000/health/detailed

# 就绪检查（Kubernetes）
curl http://localhost:3000/health/ready

# 存活检查（Kubernetes）
curl http://localhost:3000/health/live
```

### 日志管理

```bash
# 查看实时日志
docker logs -f ai-customer-app

# 查看最近100行日志
docker logs --tail 100 ai-customer-app

# 查看特定时间后的日志
docker logs --since 2024-01-01T00:00:00 ai-customer-app

# 使用日志驱动（生产环境推荐）
docker run -d \
  --log-driver=json-file \
  --log-opt max-size=10m \
  --log-opt max-file=3 \
  ai-customer-service:latest
```

### 性能监控

```bash
# 查看容器资源使用
docker stats ai-customer-app

# 查看容器详细信息
docker inspect ai-customer-app

# 进入容器调试
docker exec -it ai-customer-app sh

# 查看进程
docker top ai-customer-app
```

## 🔍 故障排除

### 常见问题

#### 1. 数据库连接失败
```bash
# 检查 PostgreSQL 状态
docker-compose ps postgres

# 查看 PostgreSQL 日志
docker-compose logs postgres

# 测试数据库连接
docker exec -it ai-customer-postgres psql -U postgres -d ai_customer_service

# 检查环境变量
docker exec ai-customer-app env | grep DATABASE_URL
```

#### 2. Redis 连接失败
```bash
# 检查 Redis 状态
docker-compose ps redis

# 测试 Redis 连接
docker exec -it ai-customer-redis redis-cli ping

# 查看 Redis 日志
docker-compose logs redis
```

#### 3. 应用启动失败
```bash
# 查看应用日志
docker-compose logs app

# 进入容器检查
docker exec -it ai-customer-app sh

# 检查文件权限
docker exec ai-customer-app ls -la /app

# 检查 Prisma 生成
docker exec ai-customer-app npx prisma generate
```

#### 4. 端口冲突
```bash
# 检查端口占用
netstat -tulpn | grep :3000

# 修改端口映射
docker-compose up -d --force-recreate -e PORT=3001
```

#### 5. 内存不足
```bash
# 查看容器内存使用
docker stats --no-stream

# 增加内存限制
docker-compose -f docker-compose.prod.yml up -d

# 或修改 docker-compose.yml
services:
  app:
    deploy:
      resources:
        limits:
          memory: 1G
```

### 调试技巧

#### 进入容器调试
```bash
# 进入运行中的容器
docker exec -it ai-customer-app sh

# 查看环境变量
env

# 检查网络
ping postgres
ping redis
ping qdrant

# 检查文件系统
ls -la /app
cat /app/logs/*.log
```

#### 使用调试模式
```bash
# 以调试模式运行
docker run -it --rm \
  -p 3000:3000 \
  -p 9229:9229 \
  --env-file .env \
  ai-customer-service:latest \
  node --inspect-brk=0.0.0.0:9229 dist/main.js
```

## 🔒 安全最佳实践

### 1. 镜像安全
```bash
# 扫描镜像漏洞
docker scan ai-customer-service:latest

# 使用 Trivy 扫描
trivy image ai-customer-service:latest

# 使用最小基础镜像
FROM node:22-alpine AS runner
```

### 2. 运行时安全
```bash
# 以非root用户运行（已配置）
USER nestjs

# 只读文件系统
docker run --read-only \
  --tmpfs /tmp \
  --tmpfs /app/logs \
  ai-customer-service:latest

# 限制 capabilities
docker run --cap-drop=ALL \
  --cap-add=NET_BIND_SERVICE \
  ai-customer-service:latest
```

### 3. 网络安全
```bash
# 创建专用网络
docker network create ai-customer-network

# 使用内部网络
docker-compose up -d

# 限制端口暴露
services:
  app:
    ports:
      - "127.0.0.1:3000:3000"  # 仅本地访问
```

### 4. 密钥管理
```bash
# 使用 Docker Secrets
echo "my_secret_password" | docker secret create db_password -

# 在 Compose 中使用
services:
  app:
    secrets:
      - db_password
    environment:
      - DATABASE_PASSWORD_FILE=/run/secrets/db_password

secrets:
  db_password:
    external: true
```

## ⚡ 性能调优

### 1. Node.js 优化
```bash
# 设置 Node.js 内存限制
ENV NODE_OPTIONS="--max-old-space-size=1024"

# 启用集群模式（多核CPU）
ENV NODE_CLUSTER=1

# 优化垃圾回收
ENV NODE_OPTIONS="--gc-interval=100"
```

### 2. 数据库优化
```bash
# PostgreSQL 连接池配置
DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=20&pool_timeout=30"

# Prisma 查询优化
ENV PRISMA_ENGINE_PROTOCOL=graphql
```

### 3. 缓存优化
```bash
# Redis 内存优化
redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru

# 应用层缓存
ENV CACHE_TTL=3600
ENV CACHE_MAX_SIZE=1000
```

### 4. 网络优化
```bash
# 启用 HTTP/2
ENV ENABLE_HTTP2=1

# 启用 Gzip 压缩
ENV ENABLE_COMPRESSION=1

# 设置 Keep-Alive
ENV KEEP_ALIVE_TIMEOUT=65000
```

## 📝 维护和更新

### 更新应用
```bash
# 拉取最新代码
git pull origin main

# 重新构建镜像
docker-compose build --no-cache app

# 滚动更新
docker-compose up -d --no-deps app

# 回滚（如果需要）
docker-compose down
git checkout HEAD~1
docker-compose up -d
```

### 备份和恢复
```bash
# 备份数据库
docker exec ai-customer-postgres pg_dump -U postgres ai_customer_service > backup.sql

# 恢复数据库
cat backup.sql | docker exec -i ai-customer-postgres psql -U postgres ai_customer_service

# 备份 Redis
docker exec ai-customer-redis redis-cli BGSAVE

# 备份 Qdrant
docker exec ai-customer-qdrant tar -czf /tmp/qdrant-backup.tar.gz /qdrant/storage
```

### 清理资源
```bash
# 清理未使用的镜像
docker image prune -a

# 清理未使用的容器
docker container prune

# 清理未使用的卷
docker volume prune

# 清理所有未使用资源
docker system prune -a --volumes
```

## 📞 支持和反馈

如有问题或建议，请通过以下方式联系：

1. **GitHub Issues**: 提交问题报告
2. **文档**: 查看项目 README
3. **日志**: 检查应用日志获取详细信息

---

**最后更新**: 2026-09-01  
**版本**: 1.0.0  
**维护者**: AI Customer Service Team
