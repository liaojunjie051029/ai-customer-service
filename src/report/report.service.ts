import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateReportDto) {
    return this.prisma.userReport.create({
      data: {
        userId: dto.userId,
        summary: dto.summary,
        needs: dto.needs,
        psychology: dto.psychology,
        interestLevel: dto.interestLevel,
        recommendProducts: dto.recommendProducts,
        score: dto.score,
      },
    });
  }

  async findAll() {
    return this.prisma.userReport.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const report = await this.prisma.userReport.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!report) throw new NotFoundException('报告不存在');
    return report;
  }

  async findByUserId(userId: string) {
    return this.prisma.userReport.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, data: Partial<CreateReportDto>) {
    await this.findById(id);
    return this.prisma.userReport.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.findById(id);
    return this.prisma.userReport.delete({ where: { id } });
  }
}
