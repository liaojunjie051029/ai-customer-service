/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return */
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import OpenAI from 'openai';
import { PrismaService } from 'src/prisma/prisma.service';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse');
import * as XLSX from 'xlsx';
import * as mammoth from 'mammoth';

@Injectable()
export class KnowledgeService implements OnModuleInit {
  private client!: any;
  private collectionName = 'knowledge_text';
  private collectionName1 = 'qwen_image';
  private collectionName2 = 'knowledge_hybrid';
  private embeddingModel: string;
  private openai: OpenAI;
  private openaitest: OpenAI;
  // logger是用于记录日志的工具，KnowledgeService.name是当前类的名称
  private logger = new Logger(KnowledgeService.name);
  private prisma: PrismaService;
  constructor() {
    this.prisma = new PrismaService();
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.LLM_BASE_URL,
    });
    // 这个是图形化的向量模型，主要用于图片和文字的融合向量化
    this.openaitest = new OpenAI({
      apiKey: process.env.OPENAITEST_API_KEY,
      baseURL: process.env.LLM_BASE_URL_TEST,
    });
    this.embeddingModel = process.env.EMBEDDING_MODEL as string;
  }
  async onModuleInit() {
    // 连接向量库
    const { QdrantClient } = await import('@qdrant/js-client-rest');
    const qdrantHost = process.env.QDRANT_HOST || 'localhost';
    this.client = new QdrantClient({ host: qdrantHost, port: 6333 });
    const collections = await this.client.getCollections();
    const exists = collections.collections.some(
      (collection) => collection.name === this.collectionName,
    );
    const exists1 = collections.collections.some(
      (collection) => collection.name === this.collectionName1,
    );
    const exists2 = collections.collections.some(
      (collection) => collection.name === this.collectionName2,
    );
    if (!exists) {
      // 创建向量集合
      await this.client.createCollection(this.collectionName, {
        vectors: {
          size: 1024,
          distance: 'Cosine',
        },
      });
      this.logger.log(
        `向量集合${this.collectionName}，${this.collectionName}创建成功`,
      );
    }
    if (!exists1) {
      await this.client.createCollection(this.collectionName1, {
        vectors: {
          size: 1024,
          distance: 'Cosine',
        },
      });
      this.logger.log(
        `向量集合${this.collectionName1}，${this.collectionName1}创建成功`,
      );
    }
    if (!exists2) {
      //创建混合检索向量库
      await this.client.createCollection(this.collectionName2, {
        vectors: {
          dense: {
            size: 1024,
            distance: 'Cosine',
          },
        },
        sparse_vectors: {
          sparse: {
            modifier: 'idf',
            //modifier: 'idf'：这是关键配置。它告诉 Qdrant 在查询时自动计算并应用逆文档频率（IDF）权重，这是实现 BM25 类排序所必需的。
            // 作用：IDF 会让稀有词（如“量子纠缠”）的权重更高，而常见词（如“的”、“是”）的权重更低。没有这个配置，所有词的权重将一视同仁，导致关键词匹配的效果大打折扣。
          },
        },
      });
      this.logger.log(
        `向量集合${this.collectionName2},${this.collectionName2}创建成功`,
      );
    }

    this.logger.log(`向量集合${this.collectionName}连接成功`);
    this.logger.log(`向量集合${this.collectionName1}连接成功`);
    this.logger.log(`向量集合${this.collectionName2}连接成功`);
    // await this.searchImage(
    //   '这是什么',
    //   'https://pic1.imgdb.cn/i/0346rEch5Z9cLxNW4wPTgN.jpg',
    // );
    // const res = await this.mergeEmbedding(
    //   '这是什么',
    //   'https://pic1.imgdb.cn/i/0346rEch5Z9cLxNW4wPTgN.jpg',
    // );
    // this.logger.log(res);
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

  //上传混合检索的向量
  async uploadhybrid(content: string, title: string) {
    // 1. 切片
    const chunks = this.splitText(content);
    this.logger.log(`文档"${title}"切成 ${chunks.length} 个片段`);

    // 2. 逐个处理
    const points: Array<{
      id: string;
      vector: { dense: number[]; sparse: { text: string; model: string } };
      payload: { content: string; title: string; index: number };
    }> = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      // 3. 向量化
      const vector = await this.getEmbedding(title + chunk);

      // 4. MD5 作为 ID
      const md5Id = this.getMD5(chunk);

      // 5. 组装成 Qdrant 格式
      points.push({
        id: md5Id,
        vector: {
          dense: vector,
          sparse: {
            text: title + chunk,
            model: 'qdrant/bm25',
          },
        },
        payload: { content: chunk, title, index: i },
      });
    }

    // 6. 批量存入 Qdrant
    const res = await this.client.upsert(this.collectionName2, {
      wait: true, //Qdrant 等这次更新完成后再返回。避免出现
      // await uploadhybrid();
      // await search();
      // uploadhybrid() 已经返回了，但紧接着搜索时，新数据可能还没完成更新。
      points,
    });
    console.log(res);
    return { message: `上传成功，共 ${chunks.length} 个片段`, res };
  }

  // 上传图片的流程: 1.图片转为向量 2.把向量和图片的MD5存入向量库
  async uploadImage(imageUrl: string, description: string) {
    const imageVector = await this.mergeEmbedding(description, imageUrl);
    const res = await this.client.upsert(this.collectionName1, {
      points: [
        {
          id: this.getImageMD5(imageUrl),
          vector: imageVector,
          payload: { description, imageUrl },
        },
      ],
    });
    console.log(`上传成功`, res);
    return { message: `上传成功`, res };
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
  // 对图片取向量
  async mergeEmbedding(text: string, imageUrl: string) {
    //这个大模型不能云服务器使用，因为会有网络冲突
    // const response = await this.openaitest.embeddings.create({
    //   model: 'nvidia/llama-nemotron-embed-vl-1b-v2:free',
    //   input: [
    //     {
    //       content: [
    //         // { type: 'text', text: text },
    //         {
    //           type: 'image_url',
    //           image_url: { url: imageUrl },
    //         },
    //       ],
    //     },
    //   ] as unknown as string[],
    //   encoding_format: 'float', // 输出向量的格式
    //   dimensions: 1024, // 输出向量的维度
    // });
    // console.log('mergeEmbedding', response.data[0].embedding);
    // return response.data[0].embedding;
    const response = await fetch(
      'https://dashscope.aliyuncs.com/api/v1/services/embeddings/multimodal-embedding/multimodal-embedding',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.DASHSCOPE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'qwen3-vl-embedding',
          input: {
            contents: [{ image: imageUrl }],
          },
          parameters: {
            dimension: 1024, // 可选，支持 2560/2048/1536/1024/768/512/256
          },
        }),
      },
    );
    const data = await response.json();
    // console.log(JSON.stringify(data).slice(0, 500));
    return data.output.embeddings[0].embedding;
  }
  // 对文字取 MD5， 作为 Qdrant 的唯一 ID
  getMD5(text: string): string {
    return createHash('md5').update(text).digest('hex');
  }
  // 对图片取 MD5 哈希，作为 Qdrant 的唯一 ID
  getImageMD5(imageUrl: string): string {
    return createHash('md5').update(imageUrl).digest('hex');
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

  // 图片匹配向量库 并初步调用文本向量匹配检索知识库
  async searchImage(query: string, imageUrl: string, limit = 3) {
    // 1.把用户问题和图片向量化
    const queryVector = await this.mergeEmbedding(query, imageUrl);

    // 2. 去 Qdrant 搜最相似的
    const results = await this.client.search(this.collectionName1, {
      vector: queryVector,
      limit: limit,
      with_payload: true, // 把 payload（原文）也返回
    });
    // console.log('results: ', results);
    // console.log(results.filter((r) => r.score > 0.7));
    const imageInfo = results.filter((r) => r.score > 0.7);

    if (imageInfo.length === 0) {
      return ['图片未找到相关知识，请重新上传图片。'];
    }

    // 把列表转为字符串
    const inputquery =
      `用户问题是： ${query}  | 用户上传的图片信息为： ` +
      imageInfo.map(
        (r, i) =>
          `[资料${i + 1}] ${r.payload.description} 图片链接为： ${r.payload.imageUrl} 置信度为： ${r.score}`,
      );
    // console.log(inputquery);

    // 调用文本向量匹配检索知识库
    const res = await this.search(inputquery);
    // console.log(' res: ', res);
    return res;
  }

  async searchHybrid(query: string, limit = 3) {
    // 1. 用户问题生成语义向量
    const queryVector = await this.getEmbedding(query);

    // 2. Dense + Sparse 同时召回，然后 RRF 融合
    const results = await this.client.query(this.collectionName2, {
      prefetch: [
        // Dense：语义检索
        {
          query: queryVector,
          using: 'dense',
          limit: 10,
        },

        // Sparse：BM25 关键词检索
        {
          query: {
            text: query,
            model: 'qdrant/bm25',
          },
          using: 'sparse',
          limit: 10,
        },
      ],

      // 3. 融合两路结果
      query: {
        fusion: 'rrf',
      },

      // 4. 融合后最终返回几个
      limit,

      with_payload: true,
    });

    return results;
  }

  // 文档转文本
  async extractText(file) {
    const { buffer, mimetype, originalname } = file;
    const ext = originalname.toLowerCase().split('.').pop();

    // Word (.docx)
    if (
      mimetype ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      ext === 'docx'
    ) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }

    // PDF
    if (mimetype === 'application/pdf' || ext === 'pdf') {
      const data = await pdfParse(buffer);
      return data.text;
    }

    // Excel (.xlsx ， .xls)
    if (
      mimetype ===
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      mimetype === 'application/vnd.ms-excel' ||
      ext === 'xlsx' ||
      ext === 'xls'
    ) {
      const workbook = XLSX.read(buffer, { type: 'buffer' });

      let result = '';
      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const csv = XLSX.utils.sheet_to_csv(sheet, { FS: '\t' });
        result += `=== Sheet: ${sheetName} ===\n${csv}\n\n`;
      }
      return result;
    }

    // 如果还可能是旧的 .doc ，可另行提示
    throw new Error(`暂不支持的文件类型: ${mimetype || ext}`);
  }

  // 对象存储绑定数据库
  async addKnowledge(
    productName: string,
    productId: string,
    category: string,
    fileType: string,
    description: string,
    storagePath: string,
  ) {
    const files = await this.prisma.knowledge.create({
      data: {
        productName: productName,
        productId: productId,
        fileType: fileType,
        description: description,
        category: category,
        storagePath: storagePath,
      },
      select: {
        id: true,
        productName: true,
        productId: true,
        fileType: true,
        description: true,
        category: true,
        storagePath: true,
      },
    });
    return files;
  }

  //搜索数据库里面的知识表
  async searchKnowledge(productId: string, category: string, fileType: string) {
    const res = await this.prisma.knowledge.findMany({
      where: {
        productId: productId,
        fileType: fileType,
        category: category,
      },
    });
    return res;
  }
}
