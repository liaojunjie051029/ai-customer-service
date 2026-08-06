// 这是MCP服务器的入口文件

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export async function createBaiduSearchMCP() {
  const transport = new StdioClientTransport({
    command: 'npx',
    args: [
      'baidu-search-mcp',
      '--max-result=5',
      '--fetch-content-count=2',
      '--max-content-length=2000',
    ],
  });

  const client = new Client({ name: 'my-client', version: '1.0.0' });
  await client.connect(transport);

  //  打印工具列表
  const tools = await client.listTools();
  console.log(
    '百度搜索 MCP 工具:',
    tools.tools.map((tool) => tool.name),
  );
  return client;
}

// 把 MCP 工具转为 OpenAI Function Calling 格式
export function convertMCPTools(mcpTools: any[]) {
  return mcpTools.map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name, // 函数名
      description: tool.description, // 函数描述
      parameters: tool.inputSchema, // 函数参数
    },
  }));
}
