// import { KnowledgeService } from '../knowledge/knowledge.service';
// import { OssService } from '../oss/oss.service';

// const knowledge = new KnowledgeService();
// const oss = new OssService();

export const tools = [
  {
    type: 'function' as const,
    function: {
      name: 'local_get_product_info',
      description: '获取产品数据如图片，视频，文档',
      strict: true,
      parameters: {
        type: 'object',
        properties: {
          productId: {
            type: 'string',
            description: '设备Id',
          },
          fileType: {
            type: 'string', // 数据类型是 string
            enum: ['image', 'video', 'document'], // 用enum限制可选值
            description: '输出类型：image-图片，video-视频，document-文档',
          },
          category: {
            type: 'string',
            enum: [
              'introduction', // 产品介绍
              'tutorial', // 使用教程
              'notes', // 注意事项
              'troubleshooting', // 故障排查
            ],
            description: '需求类型：决定获取哪方面的产品信息',
          },
        },
        required: ['productId', 'fileType', 'category'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'local_get_url',
      description: '通过文件路径，获取临时的文件网络地址',
      strict: true,
      parameters: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description: '文件路径',
          },
        },
        required: ['filePath'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'local_get_current_time',
      description: '获取当前时间',
      strict: true,
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];

// export async function executeTool(name: string, args: Record<string, string>) {
//   switch (name) {
//     case 'local_get_current_time':
//       return {
//         date: new Date().toLocaleDateString('zh-CN'),
//         time: new Date().toLocaleTimeString('zh-CN'),
//         datetime: new Date().toLocaleString('zh-CN'),
//       };
//     case 'local_get_product_info':
//       const res = await knowledge.searchKnowledge(
//         args.productId,
//         args.category,
//         args.fileType,
//       );
//       return res;
//     case 'local_get_url':
//       const url = await oss.generatePresignedUrl(args.filePath);
//       return url;
//     default:
//       return { error: `未知工具： ${name}` };
//   }
// }
