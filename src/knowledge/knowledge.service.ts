/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return */
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import OpenAI from 'openai';

@Injectable()
export class KnowledgeService implements OnModuleInit {
  private client!: any;
  private collectionName = 'knowledge_1';
  private embeddingModel: string;
  private openai: OpenAI;
  // logger是用于记录日志的工具，KnowledgeService.name是当前类的名称
  private logger = new Logger(KnowledgeService.name);
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.LLM_BASE_URL,
    });
    this.embeddingModel = process.env.EMBEDDING_MODEL as string;
  }
  async onModuleInit() {
    // 连接向量库
    const { QdrantClient } = await import('@qdrant/js-client-rest');
    this.client = new QdrantClient({ host: 'localhost', port: 6333 });
    const collections = await this.client.getCollections();
    const exists = collections.collections.some(
      (collection) => collection.name === this.collectionName,
    );
    if (!exists) {
      // 创建向量集合
      await this.client.createCollection(this.collectionName, {
        vectors: {
          size: 1024,
          distance: 'Cosine',
        },
      });
      this.logger.log(`向量集合${this.collectionName}创建成功`);
    }
    this.logger.log(`向量集合${this.collectionName}连接成功`);
  }

  // 上传文本的流程: 1.文本分割 2.按文本块向量化 3.把文本块转为MD5 4.把文本块的向量和MD5存入向量库
  async uploadText(content: string, title: string) {
    // 1. 文本分割
    const chunks = this.splitText(content);
    this.logger.log(`文档"${title}"切成 ${chunks.length} 个片段`);

    const points: {
      id: string;
      vector: number[];
      payload: { content: string; title: string; index: number };
    }[] = [];
    // 2. 按文本块向量化
    let i = 0;
    for (const chunk of chunks) {
      // 3. 把文本块转为向量
      const embedding = await this.getEmbedding(chunk);
      // 4. 把文本块转为MD5
      const MD5Id = this.getMD5(chunk);
      // 5. 把文本块的向量和MD5存入向量库
      points.push({
        id: MD5Id,
        vector: embedding,
        payload: { content: chunk, title, index: i },
      });
      i++;
    }
    // 6. 批量插入向量
    const res = await this.client.upsert(this.collectionName, { points });
    console.log(res);
    return { message: `上传成功，共 ${chunks.length} 个片段`, res };
  }

  // 文本分割
  splitText(text: string, chunksize = 500, overlap = 50): string[] {
    const chunks: string[] = [];
    const sentences = text.split(/(?<=[。！？\n])/); // 按句子分割
    let currentChunk = '';

    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length <= chunksize) {
        currentChunk += sentence;
      } else {
        if (currentChunk.length) {
          chunks.push(currentChunk.trim());
          currentChunk = currentChunk.slice(-overlap) + sentence; // 保留重叠部分
        } else {
          //如果 你的第一块段落太长，那么就直接把整段作为第一块
          currentChunk = sentence;
        }
      }
    }
    // 防止剩余的片段过短，导致无法插入
    if (currentChunk.length) {
      chunks.push(currentChunk.trim());
    }
    return chunks;
  }

  // 文本向量化
  async getEmbedding(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: this.embeddingModel,
      input: text,
    });
    return response.data[0].embedding;
  }

  // 对文字取 MD5， 作为 Qdrant 的唯一 ID
  getMD5(text: string): string {
    return createHash('md5').update(text).digest('hex');
  }

  // 问题匹配向量库
  async search(query: string, limit = 3) {
    // 1. 将问题向量化
    const queryEmbedding = await this.getEmbedding(query);

    // 2. 在向量库中搜索相似的文本块
    const res = await this.client.search(this.collectionName, {
      vector: queryEmbedding,
      limit,
      withPayload: true,
    });
    return res;
  }
}
