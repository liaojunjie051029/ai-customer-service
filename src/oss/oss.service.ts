// src/modules/oss/oss.service.ts
import { Injectable } from '@nestjs/common';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import OSS from 'ali-oss';

@Injectable()
export class OssService {
  private s3client: S3Client;
  private bucket: string;
  private ossclient: OSS;

  constructor() {
    this.bucket = process.env.OSS_BUCKET as string;
    this.s3client = new S3Client({
      endpoint: process.env.OSS_ENDPOINT,
      region: process.env.OSS_REGION,
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: process.env.OSS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.OSS_ACCESS_KEY_SECRET as string,
      },
      forcePathStyle: false,
    });

    this.ossclient = new OSS({
      region: process.env.OSS_REGION,
      accessKeyId: process.env.OSS_ACCESS_KEY_ID,
      accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
      bucket: this.bucket,
      // 设置secure为true，使用HTTPS，避免生成的下载链接被浏览器拦截
      secure: true,
      authorizationV4: true,
    });
  }

  async generatePresignedUrl(
    key: string,
    expiresIn: number = 60 * 60,
  ): Promise<string> {
    return await this.ossclient.signatureUrlV4(
      'GET',
      expiresIn,
      {
        headers: {}, // 请根据实际发送的请求头设置此处的请求头
      },
      key,
    );
    // const command = new GetObjectCommand({
    //   Bucket: this.bucket,
    //   Key: key,
    // });
    // console.log(command);
    // return getSignedUrl(this.s3client, command, { expiresIn });
  }
}
