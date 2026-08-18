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
          outputType: {
            type: 'string', // 数据类型是 string
            enum: ['image', 'video', 'document'], // 用enum限制可选值
            description: '输出类型：image-图片，video-视频，document-文档',
          },
          demandType: {
            type: 'string',
            enum: [
              'product_intro', // 产品介绍
              'usage_tutorial', // 使用教程
              'precautions', // 注意事项
              'troubleshooting', // 故障排查
            ],
            description: '需求类型：决定获取哪方面的产品信息',
          },
        },
        required: ['productId', 'outputType', 'demandType'],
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

export async function executeTool(name: string, args: Record<string, string>) {
  switch (name) {
    case 'local_get_current_time':
      return {
        date: new Date().toLocaleDateString('zh-CN'),
        time: new Date().toLocaleTimeString('zh-CN'),
        datetime: new Date().toLocaleString('zh-CN'),
      };
    case 'local_get_product_info':
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return {
        productId: args.productId,
        outputType: args.outputType,
        demandType: args.demandType,
        url: 'http://localhost:3001/static/fansdo/video(1).mp4',
      };
    default:
      return { error: `未知工具： ${name}` };
  }
}
