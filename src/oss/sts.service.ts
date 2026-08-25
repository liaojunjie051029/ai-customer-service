import { Injectable } from '@nestjs/common';
import { STS } from 'ali-oss';

@Injectable()
export class StsService {
  private sts: STS; // 创建 STS 实例
  private roleArn: string; // 角色 ARN
  private bucket: string; // 存储空间名称

  constructor() {
    console.log('sts init', process.env.OSS_STS_ROLE_ARN);
    // 在构造器中初始化 STS 实例和角色 ARN
    this.sts = new STS({
      accessKeyId: process.env.OSS_ACCESS_KEY_ID,
      accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
    });
    this.roleArn = process.env.OSS_STS_ROLE_ARN as string;
    this.bucket = process.env.OSS_BUCKET as string;
  }

  // 获取临时上传访问凭证
  async getUploadCredentials() {
    try {
      const result = await this.sts.assumeRole(this.roleArn, '', '', '');
      console.log('sts result', result);
      const creds = result.Credentials || result.credentials;

      return {
        accessKeyId: creds.AccessKeyId,
        accessKeySecret: creds.AccessKeySecret,
        securityToken: creds.SecurityToken,
        region: process.env.OSS_REGION,
        bucket: this.bucket,
        endpoint: process.env.OSS_ENDPOINT,
      };
    } catch (error) {
      console.log(error);
    }
  }
}
