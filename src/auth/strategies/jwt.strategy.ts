import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

// console.log(process.env.JWT_SECRET);

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private prisma: PrismaService) {
    // console.log(process.env.JWT_SECRET);
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // 从请求头取令牌
      ignoreExpiration: false, // 令牌过期就拒绝
      secretOrKey: process.env.JWT_SECRET || 'fallback-secret', // 用这个密钥验证
      // secretOrKey: 'test-secret',
    });
  }

  async validate(payload: { sub: string; email: string; role: string }) {
    if (payload.role === 'admin') {
      const admin = await this.prisma.admin.findUnique({
        where: { id: payload.sub },
      });
      if (!admin) throw new UnauthorizedException('管理员不存在');
      return {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: 'admin',
      };
    }

    // 默认查用户表
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) throw new UnauthorizedException('用户不存在');
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: 'user',
    };
  }
}
