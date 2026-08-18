import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {
    console.log('chat.service init');
  }

  // async onModuleInit() {
  //   const res = await this.findBySessionId('session_1');
  //   console.log(res);
  // }

  async create(dto: CreateChatDto) {
    return await this.prisma.chat.create({ data: dto });
  }

  async findByUserId(userId: string) {
    return await this.prisma.chat.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findAll() {
    return await this.prisma.chat.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBySessionId(sessionId: string) {
    return await this.prisma.chat.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getUserSessions(userId: string) {
    const chats = await this.prisma.chat.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    // 按sessionId分组
    const sessionMap = new Map<
      string,
      {
        sessionId: string;
        firstUserContent: string | null;
        lastTime: Date;
      }
    >();

    for (const chat of chats) {
      const { sessionId, content, createdAt, role } = chat;

      if (!sessionMap.has(sessionId)) {
        sessionMap.set(sessionId, {
          sessionId,
          firstUserContent: null,
          lastTime: createdAt,
        });
      }

      const session = sessionMap.get(sessionId)!;

      //更新最后时间
      if (createdAt > session.lastTime) {
        session.lastTime = createdAt;
      }

      // 如果还没记录用户第一条信息，且当前消息是用户的
      if (!session.firstUserContent && role === 'user') {
        session.firstUserContent = content;
      }
    }

    // 转换成数组
    const result = Array.from(sessionMap.values()).map((s) => ({
      sessionId: s.sessionId,
      content: s.firstUserContent ?? '',
      updatedAt: s.lastTime.toISOString(),
    }));
    // 按最后更新时间排
    result.sort(
      (a, b) =>
        new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
    );
    return result;
  }

  async delete(id: string) {
    const chat = await this.prisma.chat.findUnique({ where: { id } });
    if (!chat) throw new NotFoundException('消息不存在');
    return this.prisma.chat.delete({ where: { id } });
  }
}
