# AI Customer Service - Docker 优化部署

## 📁 目录结构

```
docker-optimized/
├── Dockerfile              # 优化的多阶段构建 Dockerfile
├── .dockerignore           # Docker 构建排除文件
├── docker-compose.yml      # 开发/测试环境配置
├── docker-compose.prod.yml # 生产环境配置
├── .env.example            # 环境变量模板
└── DOCKER_README.md        # 详细部署文档
```

## 🚀 快速开始

### 1. 配置环境变量
```bash
# 复制环境变量模板
cp docker-optimized/.env.example .env

# 编辑环境变量
nano .env
```

### 2. 使用 Docker Compose 启动
```bash
# 开发/测试环境
docker-compose -f docker-optimized/docker-compose.yml up -d

# 生产环境
docker-compose -f docker-optimized/docker-compose.prod.yml up -d
```

### 3. 查看服务状态
```bash
# 查看所有服务
docker-compose ps

# 查看应用日志
docker-compose logs -f app

# 查看资源使用
docker stats
```

## 🔧 主要优化

### 1. 多阶段构建
- **依赖阶段**: 安装生产依赖，利用缓存
- **构建阶段**: 编译 TypeScript 和生成 Prisma Client
- **运行阶段**: 最小化生产镜像

### 2. 安全性改进
- ✅ 非 root 用户运行（nestjs:nodejs）
- ✅ 只读文件系统（生产环境）
- ✅ 无特权提升（no-new-privileges）
- ✅ 资源限制（内存和 CPU）
- ✅ 安全的信号处理（tini）

### 3. 性能优化
- ✅ 层缓存优化
- ✅ 健康检查配置
- ✅ 日志轮转配置
- ✅ 资源预留和限制

### 4. 生产就绪
- ✅ 自动重启策略
- ✅ 多实例部署支持
- ✅ 完整监控和日志
- ✅ 备份和恢复支持

## 📊 镜像大小对比

| 镜像类型 | 大小 | 说明 |
|----------|------|------|
| 原始镜像 | ~1.2GB | 包含所有依赖和开发工具 |
| 优化镜像 | ~350MB | 仅包含生产依赖和运行时 |
| Alpine 基础 | ~180MB | 使用 Alpine Linux 基础镜像 |

## 🔍 监控和健康检查

### 健康检查端点
```bash
# 基础健康检查
curl http://localhost:3000/health

# 详细健康检查
curl http://localhost:3000/health/detailed

# 就绪检查
curl http://localhost:3000/health/ready

# 存活检查
curl http://localhost:3000/health/live
```

### 日志查看
```bash
# 实时日志
docker-compose logs -f app

# 最近日志
docker-compose logs --tail 100 app

# 特定服务日志
docker-compose logs postgres
docker-compose logs redis
docker-compose logs qdrant
```

## 🛠️ 故障排除

### 常见问题

#### 1. 数据库连接失败
```bash
# 检查 PostgreSQL 状态
docker-compose ps postgres

# 查看 PostgreSQL 日志
docker-compose logs postgres

# 测试数据库连接
docker exec -it ai-customer-postgres psql -U postgres -d ai_customer_service
```

#### 2. Redis 连接失败
```bash
# 检查 Redis 状态
docker-compose ps redis

# 测试 Redis 连接
docker exec -it ai-customer-redis redis-cli ping
```

#### 3. 应用启动失败
```bash
# 查看应用日志
docker-compose logs app

# 进入容器调试
docker exec -it ai-customer-app sh

# 检查环境变量
docker exec ai-customer-app env
```

## 🔒 安全建议

### 1. 密钥管理
- ✅ 使用强密码
- ✅ 定期轮换密钥
- ✅ 使用 Docker Secrets（生产环境）
- ✅ 避免在代码中硬编码密钥

### 2. 网络安全
- ✅ 使用内部网络
- ✅ 限制端口暴露
- ✅ 启用防火墙规则
- ✅ 使用反向代理

### 3. 镜像安全
- ✅ 定期更新基础镜像
- ✅ 扫描镜像漏洞
- ✅ 使用最小基础镜像
- ✅ 签名镜像

## 📈 性能调优

### 1. 数据库优化
- 调整 PostgreSQL 连接池大小
- 优化查询性能
- 定期维护和清理

### 2. 缓存优化
- 配置 Redis 内存限制
- 设置合适的过期策略
- 监控缓存命中率

### 3. 应用优化
- 启用集群模式（多核 CPU）
- 调整 Node.js 内存限制
- 优化日志级别

## 📝 维护指南

### 更新应用
```bash
# 拉取最新代码
git pull origin main

# 重新构建镜像
docker-compose build --no-cache app

# 滚动更新
docker-compose up -d --no-deps app
```

### 备份数据
```bash
# 备份数据库
docker exec ai-customer-postgres pg_dump -U postgres ai_customer_service > backup.sql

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

如有问题或建议，请：
1. 查看详细文档：`DOCKER_README.md`
2. 检查应用日志
3. 联系开发团队

---

**版本**: 1.0.0  
**最后更新**: 2026-09-01  
**维护者**: AI Customer Service Team
