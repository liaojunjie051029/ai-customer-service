// src/modules/oss/oss.service.ts
import { Injectable } from '@nestjs/common';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class OssService {
  private s3client: S3Client;
  private bucket: string;

  constructor() {
    this.bucket = process.env.OSS_BUCKET as string;
    this.s3client = new S3Client({
      endpoint: process.env.OSS_ENDPOINT,
      region: process.env.OSS_REGION,
      credentials: {
        accessKeyId: process.env.OSS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.OSS_ACCESS_KEY_SECRET as string,
      },
      forcePathStyle: false,
    });
  }

  generatePresignedUrl(
    key: string,
    expiresIn: number = 60 * 60,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    console.log(command);
    return getSignedUrl(this.s3client, command, { expiresIn });
  }
}
