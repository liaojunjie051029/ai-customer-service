import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { KnowledgeService } from 'src/knowledge/knowledge.service';
import OpenAI from 'openai';
import { Observable, Subscriber } from 'rxjs';

@Injectable()
export class AiService implements OnModuleInit {
  private client: OpenAI;
  private model: string;

  constructor(
    private knowledgeService: KnowledgeService,
    private prisma: PrismaService,
  ) {
    // 用百炼的地址和 Key 初始化 OpenAI 客户端
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.LLM_BASE_URL,
    });
    this.model = process.env.LLM_MODEL || 'qwen3.7-flash-2026-07-15';
  }

  async onModuleInit() {
    // const res = await this.chat('你好');
    // console.log(res);
    // await this.getUserProfile('user001');
  }

  /**
   * 发送消息给 AI，获取回复
   * @param messages - 对话历史，格式: [{ role: 'user', content: 'xxx' }, { role: 'assistant', content: 'yyy' }]
   * @returns AI 的回复文本
   */
  async chat(content: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: '你是一个助手' },
        { role: 'user', content },
      ],
    });

    return response.choices[0].message.content || '';
  }

  // AI分析用户画像
  async getUserProfile(userId: string) {
    const history = await this.prisma.chat.findMany({
      where: { userId: userId },
      select: { content: true, role: true },
      orderBy: { createdAt: 'desc' },
      take: 100, // 限制最多取 100 条，防止上下文过长
    });

    console.log(history);

    // 2. 检查是否有聊天记录
    if (history.length === 0) {
      throw new BadRequestException('该用户暂无聊天记录，无法生成画像');
    }

    // 3. 构建提示词（移除 {{chatHistory}} 占位符）
    const systemPrompt = `
# 用户画像分析任务

你是一个专业的用户画像分析专家。请根据提供的用户聊天记录，提取并生成该用户的结构化画像信息。

## 分析要求

请从以下维度分析用户：

### 1. 用户偏好 (preferences)
从对话中提取用户的显式和隐式偏好，包括但不限于：
- **产品偏好**：用户感兴趣的产品类型、品牌、规格等
- **服务偏好**：用户倾向的服务方式（如快速响应、详细解释等）
- **沟通风格**：用户的语言习惯、表达方式
- **使用场景**：用户使用设备的具体场景和需求
- **关注点**：用户最在意的方面（如安全性、性价比、易用性等）

### 2. 关键记忆 (memories)
从对话中提取重要的、值得长期记忆的信息，包括但不限于：
- **个人信息**：用户的职业、行业、公司规模等
- **设备信息**：用户管理的设备类型、数量、使用情况
- **痛点问题**：用户反复提及的问题或困扰
- **重要事件**：用户经历的关键事件或决策节点
- **历史决策**：用户做过的购买决策、设置变更等

## 输出格式

请以**纯 JSON** 格式输出结果，严格遵循以下结构，无法分析的数据请使用 null：

{
  "name": "用户的姓名或称呼（若未提及则返回 null）",
  "preferences": {
    "product": ["偏好的产品类型列表，如 ['挖掘机', '剪叉车']"],
    "service": ["偏好的服务方式列表，如 ['远程技术支持', '快速响应']"],
    "communication": "用户的沟通风格描述，如 '专业直接，使用行业术语'",
    "scenario": ["用户的主要使用场景列表，如 ['建筑工地', '设备监控']"],
    "concerns": ["用户的主要关注点列表，如 ['安全性', 'GPS信号']"]
  },
  "memories": {
    "personal_info": {
      "occupation": "职业（如 '设备管理员'）",
      "industry": "行业（如 '建筑工程'）",
      "company_scale": "公司规模（如 '50-200人'）"
    },
    "devices": {
      "types": ["设备类型列表，如 ['剪叉车', '挖掘机']"],
      "count": "设备数量（如 5）",
      "key_usage": "设备的主要使用场景描述"
    },
    "pain_points": ["用户的主要痛点列表，如 ['GPS信号弱', '频繁告警']"],
    "key_events": ["重要事件列表，如 ['接入了鼎立平台']"],
    "decisions": ["历史决策列表，如 ['未使用锁机功能']"]
  }
}

## 注意事项

1. **只输出纯 JSON**，不要包含任何 Markdown 标记、解释文字或代码块
2. **必须使用双引号**，不能使用单引号
3. **所有字段必须存在**，没有信息的字段使用 null
4. **数组字段**如果没有数据，使用空数组 []
      `;

    // 4. 构建消息列表（将聊天记录作为后续消息）
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map((msg) => ({
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
      })),
      {
        role: 'user',
        content:
          '请根据以上所有聊天记录，分析并生成我的完整用户画像。只输出纯 JSON，不要有任何额外文字。',
      },
    ];

    const res = await this.client.chat.completions.create({
      model: this.model,
      messages: messages as any[],
      response_format: { type: 'json_object' }, // 强制 JSON 输出
      temperature: 0.3, // 降低随机性，提高稳定性
    });

    return res.choices[0].message.content;
    // return { history: history };
    // const oldprofile = await this.prisma.userProfile.findUnique({
    //   where: { userId: userId },
    // });
  }

  // 实现流式输出
  // 父方法：创建 Observable 管道
  chatStram(
    userId: string,
    sessionId: string,
    content: string,
  ): Observable<any> {
    return new Observable((subscriber) => {
      this.centerAI(subscriber, userId, sessionId, content);
    });
  }
  // 实现对话功能
  async centerAI(
    subscriber: Subscriber<any>,
    userId: string,
    sessionId: string,
    content: string,
  ) {
    // 1.保存用户消息
    await this.prisma.chat.create({
      data: { content, role: 'user', sessionId, userId },
    });

    const response = await this.client.chat.completions.create({
      model: this.model,
      // stream: true,
      messages: [
        { role: 'system', content: '你是一个助手' },
        { role: 'user', content },
      ],
    });

    await this.prisma.chat.create({
      data: {
        content: response.choices[0].message.content || '',
        role: 'assistant',
        sessionId,
        userId,
      },
    });

    console.log(response);
    subscriber.next({ data: '[DONE]' });
    subscriber.complete();
    return response.choices[0].message.content;

    // 2. 获取用户历史对话
    // const history = await this.prisma.chat.findMany({
    //   where: { sessionId: sessionId },
    //   select: { content: true, role: true },
    // });

    // // 3. 获取知识库内容
    // const knowledge = await this.knowledgeService.search(content);

    // // 4. 获取用户画像
    // const profile = await this.getUserProfile(userId);
  }
}
