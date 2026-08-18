import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private redis: Redis;

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT || '6379'),
    });
  }

  /**
   * 存储用户画像
   * @param userId 用户ID
   * @param profile 画像对象，例如: { preferences: '...', memories: '...' }
   * @param ttl 过期时间（秒），默认 1200（20分钟）
   */
  async setUserProfile(
    userId: string,
    profile: Record<string, string>,
    ttl: number = 1200,
  ): Promise<void> {
    const key = `profile:${userId}`;

    await this.redis.hset(key, profile);

    await this.redis.expire(key, ttl);
  }
  /**
   * 获取用户画像
   * @param userId 用户ID
   * @returns 画像对象 或 null（缓存未命中）
   */
  async getUserProfile(userId: string): Promise<Record<string, string> | null> {
    const key = `profile:${userId}`;
    try {
      const profile = await this.redis.hgetall(key);
      return profile;
    } catch (error) {
      console.error('Error retrieving user profile:', error);
      return null;
    }
  }
  /**
   * 推送消息到队列尾端
   * @param sessionId 会话ID
   * @param message 消息对象 { role: 'user', content: '你好' }
   * @param maxLength 队列最大长度，默认100
   * @param ttl 过期时间（秒），默认300（5分钟）
   */
  async pushMessage(
    sessionId: string,
    message: { role: string; content: string },
    maxLength: number = 100,
    ttl: number = 300,
  ): Promise<void> {
    const key = `session:${sessionId}`;
    // 推到队尾
    await this.redis.rpush(key, JSON.stringify(message));
    // 保存队列长度
    await this.redis.ltrim(key, -maxLength, -1);
    // 说明: -maxLength 表示从尾部往前数 maxLength 个，-1 表示到最后

    // 重置过期时间（每次有新消息就刷新五分钟）
    await this.redis.expire(key, ttl);
  }
  /**
   * 从数据库加载历史消息到Redis
   * @param sessionId 会话ID
   * @param messages 从数据库查出来的消息数组
   * @param maxLength 队列最大长度，默认100
   * @param ttl 过期时间（秒），默认300（5分钟）
   */
  async loadMessages(
    sessionId: string,
    messages: { role: string; content: string }[],
    maxLength: number = 100,
    ttl: number = 300,
  ): Promise<void> {
    const key = `session:${sessionId}`;

    // 清空旧数据
    await this.redis.del(key);

    // 如果有消息，批量插入
    await this.redis.rpush(key, ...messages.map((m) => JSON.stringify(m)));

    // 保存队列长度
    await this.redis.ltrim(key, -maxLength, -1);

    // 重置过期时间（每次有新消息就刷新五分钟）
    await this.redis.expire(key, ttl);
  }

  /**
   * 获取历史消息（用于AI对话）
   * @param sessionId 会话ID
   * @param limit 获取条数，默认30
   * @returns 消息数组
   */
  async getMessages(
    sessionId: string,
    limit: number = 30,
  ): Promise<{ role: string; content: string }[]> {
    const key = `session:${sessionId}`;

    // 从队列尾部获取最新的 limit 条消息
    const messages = await this.redis.lrange(key, -limit, -1);
    return messages.map((m) => JSON.parse(m));
  }
  onModuleDestroy() {
    this.redis.disconnect();
  }
}
