import { Body, Controller, Get, Post } from '@nestjs/common';
import { StsService } from './sts.service';
import { OssService } from './oss.service';
import { urlDto } from './dto/oss.dto';
import { ApiOperation } from '@nestjs/swagger';

@Controller('oss')
export class OssController {
  constructor(
    private readonly stsService: StsService,
    private readonly ossService: OssService,
  ) {}

  @Get('sts-token')
  @ApiOperation({ summary: '获取上传凭证' })
  async getUploadCredentials() {
    return this.stsService.getUploadCredentials();
  }

  @Post('signed-url')
  @ApiOperation({ summary: '获取签名URL' })
  async getSignedUrl(@Body() file: urlDto) {
    const url = await this.ossService.generatePresignedUrl(file.filePath, 300);
    return { url, expiresIn: 300 };
  }
}
