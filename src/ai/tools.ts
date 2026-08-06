export const tools = [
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

export function executeTool(name: string, args: Record<string, string>) {
  switch (name) {
    case 'local_get_current_time':
      return {
        date: new Date().toLocaleDateString('zh-CN'),
        time: new Date().toLocaleTimeString('zh-CN'),
        datetime: new Date().toLocaleString('zh-CN'),
      };
    default:
      return { error: `未知工具： ${name}` };
  }
}
