import { Controller, Post, Body } from '@nestjs/common';
import { ProductService } from './product.service';
import { createProductDto, getProductSeriesDto } from './dto/product.dto';

@Controller('product')
export class ProductController {
  constructor(private productService: ProductService) {}
  @Post('addproduct')
  async addproduct(@Body() productData: createProductDto): Promise<any> {
    return await this.productService.addproduct(productData);
  }
  @Post('getproductseries')
  async getproductSeries(@Body() id: getProductSeriesDto): Promise<any> {
    return await this.productService.getproductSeries(id.categoryId);
  }
  @Post('getproductserieslist')
  async getproductSeriesList(): Promise<any> {
    return await this.productService.getproductSeriesList();
  }
}
