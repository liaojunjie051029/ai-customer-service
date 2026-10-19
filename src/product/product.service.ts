import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { createProductDto } from './dto/product.dto';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  async addproduct(productData: createProductDto): Promise<any> {
    return await this.prisma.productSeries.create({
      data: productData,
      select: {
        id: true,
        name: true,
        introduction: true,
        precautions: true,
        FromPath: true,
        verificationDocuments: true,
      },
    });
  }

  async getproductSeries(categoryId: string): Promise<any> {
    return await this.prisma.productSeries.findUnique({
      where: {
        id: categoryId,
      },
      select: {
        id: true,
        name: true,
        introduction: true,
        precautions: true,
        FromPath: true,
        verificationDocuments: true,
      },
    });
  }

  async getproductSeriesList(): Promise<any> {
    return await this.prisma.productSeries.findMany({
      select: {
        id: true,
        name: true,
      },
    });
  }

  //   async deleteproduct() {
  //     return await this.prisma.productSeries.delete({
  //       where: {
  //         id: '180dbe4b-1701-401b-a643-c6d7548993bc',
  //       },
  //     });
  //   }
}
