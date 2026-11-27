import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RedisService } from 'src/redis/redis.service';
import { KnowledgeService } from 'src/knowledge/knowledge.service';
import { ProductService } from 'src/product/product.service';
import { OssService } from 'src/oss/oss.service';
import { ToolsService } from './tools.service';
import OpenAI from 'openai';
import { Observable, Subscriber } from 'rxjs';
// import { tools } from './tools';
import { createBaiduSearchMCP, convertMCPTools } from './mcp-client';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

@Injectable()
export class AiService implements OnModuleInit {
  private client: OpenAI;
  private model: string;
  private baiduMcpClient!: Client; // 百度搜索客户端

  constructor(
    private ProductService: ProductService,
    private knowledgeService: KnowledgeService,
    private prisma: PrismaService,
    private redis: RedisService,
    private ossService: OssService,
    private toolsService: ToolsService,
  ) {
    // 用百炼的地址和 Key 初始化 OpenAI 客户端
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.LLM_BASE_URL,
    });
    this.model = process.env.LLM_MODEL || 'qwen3.7-flash-2026-07-15';
  }
  private get tools() {
    //使用了 get 关键字，意味着 tools 虽然看起来像一个属性，但实际上是一个方法。

    // 调用方式：在你的类内部，你直接写 this.tools 就可以获取数据，不需要加括号写成 this.tools()。

    // 作用：它把内部复杂的逻辑封装了起来，对外（或对类内）暴露成一个简单的变量。
    return this.toolsService.getDefinitions();
  }

  async onModuleInit() {
    try {
      this.baiduMcpClient = await createBaiduSearchMCP();
      console.log('本地工具列表:', this.tools);
      // this.chatStram(
      //   'cf76d3fb-6ead-4759-bdd1-bdbaa9cb928f',
      //   'session_test10',
      //   '截至今天为止，长沙这两个月的平均气温是多少',
      // );
      // this.testRedis('cf76d3fb-6ead-4759-bdd1-bdbaa9cb928f', 'session_test4');
    } catch (error) {
      console.error('MCP 连接失败:', error);
    }
  }

  // redis测试
  async testRedis(userId: string, sessionId: string) {
    // const profile = await this.prisma.userProfile.findUnique({
    //   where: { userId: userId },
    // });
    // // 整理数据
    // const profileData = {
    //   name: profile?.name || '暂无数据',
    //   preferences: profile?.preferences || '暂无数据',
    //   memories: profile?.memories || '暂无数据',
    // };
    // if (profile) {
    //   await this.redis.setUserProfile(userId, profileData);
    // }
    // const res = await this.redis.getUserProfile(userId);
    // console.log(profile, res);

    // 获取聊天记录
    const historylist = await this.prisma.chat.findMany({
      where: { sessionId: sessionId },
      select: { content: true, role: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const history = historylist.reverse();
    console.log('数据库', history);
    await this.redis.loadMessages(sessionId, history);
    const messages = await this.redis.getMessages(sessionId);
    console.log('redis', messages);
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
    console.log(response.choices[0].message.content);

    return response.choices[0].message.content || '';
  }

  // AI分析用户画像
  async getUserProfile(userId: string) {
    const historylist = await this.prisma.chat.findMany({
      where: { userId: userId },
      select: { content: true, role: true },
      orderBy: { createdAt: 'desc' },
      take: 100, // 限制最多取 100 条，防止上下文过长
    });
    const history = historylist.reverse();

    console.log(history);

    // 2. 检查是否有聊天记录
    if (history.length === 0) {
      throw new BadRequestException('该用户暂无聊天记录，无法生成画像');
    }

    // 1. 获取用户已有画像
    const oldProfile = await this.prisma.userProfile.findUnique({
      where: { userId: userId },
    });
    console.log('oldProfile', oldProfile);

    // 3. 构建提示词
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

      ### 3. 结合旧版用户画像
      结合旧版用户画像，将缺失的部分补充完整。
      旧版画像内容为： ${JSON.stringify(oldProfile) || 'null'}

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
    console.log(messages);

    const res = await this.client.chat.completions.create({
      model: this.model,
      messages: messages as any[],
      response_format: { type: 'json_object' }, // 强制 JSON 输出
      temperature: 0.3, // 降低随机性，提高稳定性
    });

    const newProfile = JSON.parse(res.choices[0].message.content as string);

    const name = newProfile.name ?? null;
    const preferences = newProfile.preferences ?? null;
    const memories = newProfile.memories ?? null;

    const preferencesStr = JSON.stringify(preferences);
    const memoriesStr = JSON.stringify(memories);

    console.log('newProfile', newProfile, typeof newProfile);

    const result = await this.prisma.userProfile.upsert({
      where: { userId: userId },
      update: { name, preferences: preferencesStr, memories: memoriesStr },
      create: {
        userId,
        name,
        preferences: preferencesStr,
        memories: memoriesStr,
      },
    });

    console.log('保存成功', result);
    return result;
  }

  // 实现流式输出
  // 父方法：创建 Observable 管道
  chatStram(
    userId: string,
    sessionId: string,
    content: string,
  ): Observable<any> {
    console.log('开始流式输出');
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
    try {
      console.log(sessionId);
      // 1. 获取用户历史对话
      let history = await this.redis.getMessages(sessionId);
      if (!history) {
        // 如果缓存中没有历史对话，
        const historylist = await this.prisma.chat.findMany({
          where: { sessionId: sessionId },
          select: { content: true, role: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });

        history = historylist.reverse();

        await this.redis.loadMessages(sessionId, history);
      }

      // 2.保存用户消息
      await this.prisma.chat.create({
        data: { content, role: 'user', sessionId, userId },
      });
      //把这条数据推到缓存
      await this.redis.pushMessage(sessionId, { role: 'user', content });

      // console.log('history', history);
      // 3. 获取知识库内容
      const knowledge = await this.knowledgeService.search(content);
      // 格式化知识库
      const formatKnowledge = (knowledge: any[]) => {
        if (!knowledge || knowledge.length === 0) return '（暂无相关知识）';
        return knowledge
          .map(
            (item, idx) =>
              `【片段 ${idx + 1}】标题：${item.payload.title}\n内容：${item.payload.content}`,
          )
          .join('\n\n');
      };

      // console.log('knowledge', formatKnowledge(knowledge));
      // 4. 获取数据库用户画像
      // 获取缓存中的用户画像
      let profile = await this.redis.getUserProfile(userId);
      if (!profile) {
        const res = await this.prisma.userProfile.findUnique({
          where: { userId: userId },
        });
        profile = {
          name: res?.name || '暂无数据',
          preferences: res?.preferences || '暂无数据',
          memories: res?.memories || '暂无数据',
        };
        // 缓存用户画像
        await this.redis.setUserProfile(userId, profile);
      }

      // 格式化用户画像（将 preferences 和 memories 从字符串解析为对象）
      const formatProfile = (profile: any) => {
        if (!profile) return '（暂无用户画像）';
        return JSON.stringify(
          {
            name: profile.name,
            preferences: profile.preferences
              ? JSON.parse(profile.preferences)
              : null,
            memories: profile.memories ? JSON.parse(profile.memories) : null,
          },
          null,
          2,
        );
      };
      // console.log('profile', formatProfile(profile));

      // 5. 把MCP方法和本地方法组合
      const baiduMcpTools = await this.baiduMcpClient.listTools();
      const openaiTools = convertMCPTools(baiduMcpTools.tools);
      console.log('百度搜索 MCP 工具列表', openaiTools);
      console.log('本地工具列表：', this.tools);

      const allTools = [...this.tools, ...openaiTools];

      // 6. 构建系统提示
      const systemPrompt = `# 系统指令

        你是一位专业的 AI 客服助手，。请严格按照以下要求处理用户问题。

        ## 可用上下文

        ### 1. 知识库片段
        {{KNOWLEDGE}}

        以上是从平台知识库中检索到的相关文档片段，请优先采用其中的信息回答用户问题。若多个片段内容相关，可综合引用；若与问题无关，则忽略。

        ### 2. 用户画像
        {{PROFILE}}

        该画像包含用户的偏好、历史记忆等信息。请在回答时参考画像，使回复更个性化（例如：若用户偏好简洁，则避免冗长；若用户曾关注过某些功能，可主动提及）。

        ## 工具调用权限

        - **获取当前时间**：若问题涉及“今天”“现在”“最新”等时效信息，可调用 local_get_current_time 获取当前日期时间。
        - **百度搜索**：若知识库无相关信息，且用户需要实时资讯或外部知识，可调用 百度搜索方法 进行搜索。调用后需告知用户“正在搜索”，并在回答末尾注明“信息来源：百度搜索”。

        ## 回答规范

        1. 逻辑清晰，可使用分点或分段；
        2. 优先引用知识库，并在引用时注明来源（如“根据知识库文档《xxx》”）；
        3. 参考用户画像调整语气和重点；
        4. 若问题超出能力范围（如涉及具体用户数据操作），应引导用户联系人工客服或查看帮助中心；
        5. 保持礼貌、专业，不编造信息，不承诺无法实现的功能。

        ---

        现在，请根据以上指令和对话历史，针对当前用户的最新消息给出回复。`
        .replace('{{KNOWLEDGE}}', formatKnowledge(knowledge))
        .replace('{{PROFILE}}', formatProfile(profile));

      // console.log('systemPrompt', systemPrompt);

      // 7. 构建用户输入
      const messages: any[] = [
        { role: 'system', content: systemPrompt },
        ...history.map((msg) => ({
          role: msg.role as 'user' | 'assistant' | 'system' | 'tool',
          content: msg.content,
        })),
        { role: 'user', content: content },
      ];
      console.log('messages', messages);

      // 8. 循环处理工具调用（核心改动）
      let maxIterations = 10; // 防止死循环

      while (maxIterations > 0) {
        maxIterations--;
        // ★ 第一次调用：不用流式，判断有没有工具调用
        subscriber.next({
          data: JSON.stringify({
            type: 'progress',
            text: '判断是否需要方法中',
          }),
        });
        console.log('正在选择方法');
        const response = await this.client.chat.completions.create({
          model: this.model,
          messages: messages,
          tools: allTools,
          tool_choice: 'auto', // 让模型自动决定是否调用工具
          parallel_tool_calls: true, // 允许并行调用（如果条件允许）
          stream: false, // ← 关键：开启流式
          // stream_options: { include_usage: true }, // 获取消耗的token
        });

        const messageFromAPI = response.choices[0].message;
        const aiMessage: {
          role: 'assistant';
          content: string;
          tool_calls?: any[];
        } = {
          content: messageFromAPI.content || '',
          role: 'assistant',
          tool_calls: messageFromAPI.tool_calls,
        };
        console.log('messageFromAPI', messageFromAPI);
        console.log('aiMessage', aiMessage);

        // ★ 如果没有工具调用，说明AI准备直接回答了
        if (!aiMessage.tool_calls || aiMessage.tool_calls.length === 0) {
          // 这时候用流式输出最终的回复
          subscriber.next({
            data: JSON.stringify({
              type: 'progress',
              text: '无需方法调用,正在生成回答',
            }),
          });
          console.log('无方法调用,正在生成回答');

          // 把AI的回复加到消息列表
          messages.push(aiMessage);
          messages.push({
            role: 'system',
            content: `请根据以上工具调用结果，生成最终回答。

          回答规则：
          1. 图片链接格式：[IMAGE:url1,url2]
          2. 视频链接格式：[VIDEO:url]
          3. 文档链接格式：[DOC:url]
          4. 文本内容正常输出
          5. 语言简洁明了，结构清晰
          6. 直接给出回答，不要提及工具调用过程
          7. 先输出纯文本，再输出图片、视频、文档链接`,
          });

          if (messages[messages.length - 1].role === 'assistant') {
            messages.push({
              role: 'user',
              content: `结合用户本轮提出的问题：'${content}',和上面方法调用的结果以及大模型的回答，如果没有调用方法也不要乱编造，检查并核实，并确保回复的答案与用户实际需求一致。在回复中，不要说通过检查核实什么的，你自己对上面的回复校验就行，你输出的内容应该聚焦在用户需求。`,
            });
          }

          console.log('messages', messages);
          // 用流式输出最终回复
          const stream = await this.client.chat.completions.create({
            model: this.model,
            messages: messages,
            stream: true, // ← 这里才用流式
            stream_options: { include_usage: true },
          });

          // 监听流式输出
          let fullReply = '';
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta.content;
            if (text) {
              fullReply += text;
              subscriber.next({
                data: JSON.stringify({ type: 'content', text: text }),
              });
            }
            if (chunk.usage) {
              console.log('usage', chunk.usage);
            }
          }

          // 保存完整回复
          await this.prisma.chat.create({
            data: { content: fullReply, role: 'assistant', sessionId, userId },
          });
          // 保存完整回复到Redis
          await this.redis.pushMessage(sessionId, {
            role: 'assistant',
            content: fullReply,
          });

          break; // 跳出循环
        }

        // ★ 如果有工具调用，执行工具
        messages.push(aiMessage);

        for (const toolCall of aiMessage.tool_calls) {
          const name = toolCall.function.name;
          const args = JSON.parse(toolCall.function.arguments);

          // 发送工具调用进度
          subscriber.next({
            data: JSON.stringify({
              type: 'tool',
              text: `正在调用: ${name}`,
            }),
          });

          // 执行工具
          let result;
          if (name.includes('local')) {
            result = await this.toolsService.executeTool(name, args);
          } else if (name === 'baidu_search' || name === 'fetch_url') {
            result = await this.baiduMcpClient.callTool({
              name,
              arguments: args,
            });
          }

          //发送工具结果
          subscriber.next({
            data: JSON.stringify({
              type: 'tool_result',
              text: `${name} 执行完成`,
            }),
          });

          // 把工具结果加到消息列表
          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });
        }

        // 继续循环，让AI根据工具结果决定下一步
        subscriber.next({
          data: JSON.stringify({
            type: 'progress',
            text: '正在分析工具结果',
          }),
        });
      }

      // 9. 完成
      subscriber.next({ data: JSON.stringify({ type: 'done', text: '' }) });
      subscriber.complete();
    } catch (e) {
      console.log(e);
      subscriber.next({
        data: JSON.stringify({ type: 'error', text: e.message }),
      });
      subscriber.complete();
    }
  }

  // 父级方法;
  inputWithPictureStream(
    userId: string,
    sessionId: string,
    content: string,
    imageUrl: string,
  ): Observable<any> {
    console.log('inputWithPictureStream');
    return new Observable((subscriber) => {
      this.inputWithPicture(subscriber, userId, sessionId, content, imageUrl);
    });
  }

  async inputWithPicture(
    subscriber: Subscriber<any>,
    userId: string,
    sessionId: string,
    question: string,
    imageUrl: string,
  ) {
    try {
      console.log(sessionId);
      // 1. 获取用户历史对话
      let history = await this.redis.getMessages(sessionId);
      if (!history) {
        // 如果缓存中没有历史对话，
        const historylist = await this.prisma.chat.findMany({
          where: { sessionId: sessionId },
          select: { content: true, role: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });

        history = historylist.reverse();

        await this.redis.loadMessages(sessionId, history);
      }

      // 2.保存用户消息
      await this.prisma.chat.create({
        data: {
          content: question,
          role: 'user',
          sessionId,
          userId,
          imgUrl: imageUrl,
        },
      });
      //把这条数据推到缓存
      await this.redis.pushMessage(sessionId, {
        role: 'user',
        content: question,
      });

      // 3. 获取知识库内容
      const info = (await this.knowledgeService.searchImage(
        question,
        imageUrl,
      )) as any[];
      console.log('info', info);
      if (info[0] === '图片未找到相关知识，请重新上传图片。') {
        subscriber.next({
          data: JSON.stringify({
            type: 'error',
            text: info,
          }),
        });
        subscriber.next({ data: JSON.stringify({ type: 'done', text: '' }) });
        subscriber.complete();
      }
      const infoText = info
        .map(
          (item, i) =>
            `资料[${i + 1}]: ${item.payload.title}, ` + item.payload.content,
        )
        .join('\n');

      // 合并的一步：分析需求 + 选择工具
      const prompt = `你是智能产品助手，根据用户问题和知识库信息，直接调用合适的工具。

                    ## 知识库信息
                    ${infoText}

                    ## 可用工具
                    - local_get_product_info：获取产品信息，返回产品信息的网络链接
                      - productId: 产品编号
                      - fileType: image|video|document|all
                      - category: introduction|tutorial|notes|troubleshooting
                    - local_get_url：根据文件路径，获取该文件的有时效的网络地址
                      - storagePath: 文件路径
                      输出格式为{
                                  "url": "...",
                                  "expiresIn": 300
                                }

                    ## 规则
                    1. 从问题中提取产品编号
                    2. 根据问题意图选择fileType
                    3. 根据内容类型选择category
                    4. 直接调用工具，不要输出文字
                    5. 得到了文件路径（storagePath）以后，必须要调用local_get_url工具

                    现在处理用户问题：${question}`;

      console.log('prompt:', prompt);

      const messages: any[] = [{ role: 'user', content: prompt }];
      subscriber.next({
        data: JSON.stringify({
          type: 'progress',
          text: '正在分析用户需求',
        }),
      });
      let result = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: this.tools,
        tool_choice: 'auto',
        stream: false, // ← 关键：开启流式
      });

      console.log('第一次大模型调用结果:', result.choices[0].message);
      console.log('工具调用列表:', result.choices[0].message.tool_calls);

      let aiMessage = result.choices[0].message;
      let maxcount = 10;

      // 判断要不要调用工具
      while (aiMessage.tool_calls && maxcount > 0) {
        maxcount--;
        console.log(`\n--- 第 ${10 - maxcount} 轮工具调用 ---`);
        messages.push(aiMessage);

        for (const toolCall of aiMessage.tool_calls) {
          if (toolCall.type === 'function') {
            let res;
            subscriber.next({
              data: JSON.stringify({
                type: 'tool',
                text: `正在调用: ${toolCall.function.name}`,
              }),
            });
            res = await this.toolsService.executeTool(
              toolCall.function.name,
              JSON.parse(toolCall.function.arguments),
            );
            res = { content: res };
            messages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              content: JSON.stringify(res.content),
            });
            console.log('工具调用结果:', res);
            subscriber.next({
              data: JSON.stringify({
                type: 'tool_result',
                text: `${toolCall.function.name} 执行完成`,
              }),
            });
          }
        }

        result = await this.client.chat.completions.create({
          model: this.model,
          messages,
          tools: this.tools,
          tool_choice: 'auto',
        });

        aiMessage = result.choices[0].message;
        console.log('aimessage', aiMessage);
      }
      if (!aiMessage.tool_calls) {
        messages.push(aiMessage);
      }

      subscriber.next({
        data: JSON.stringify({
          type: 'progress',
          text: '正在生成最终回答',
        }),
      });

      // 检查回答是否符合要求
      messages.push({
        role: 'system',
        content: `请根据以上工具调用结果，生成最终回答。

          回答规则：
          1. 图片链接格式：[IMAGE:url1,url2]
          2. 视频链接格式：[VIDEO:url]
          3. 文档链接格式：[DOC:url]
          4. 文本内容正常输出
          5. 语言简洁明了，结构清晰
          6. 直接给出回答，不要提及工具调用过程
          7. 先输出纯文本，再输出图片、视频、文档链接`,
      });

      // 流式输出最终回答
      const finalStream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        // tools: this.tools,
        stream: true,
      });

      let fullAnswer = '';

      for await (const chunk of finalStream) {
        const content = chunk.choices?.[0]?.delta?.content;
        if (content) {
          fullAnswer += content;
          console.log('最终回答:', content);
          subscriber.next({
            data: JSON.stringify({
              type: 'content',
              text: content,
            }),
          });
        }
      }

      // 保存完整回复
      await this.prisma.chat.create({
        data: { content: fullAnswer, role: 'assistant', sessionId, userId },
      });
      // 保存完整回复到Redis
      await this.redis.pushMessage(sessionId, {
        role: 'assistant',
        content: fullAnswer,
      });
      subscriber.next({ data: JSON.stringify({ type: 'done', text: '' }) });
      subscriber.complete();
    } catch (error) {
      console.error('Error:', error);
      subscriber.error(error);
    }

    // const searchResult = await this.knowledgeService.searchImage(
    //   question,
    //   imageUrl,
    // );
    // console.log('searchResult', searchResult);

    // // searchImage may return a string (no match) or an array (matched)
    // const infoText = Array.isArray(searchResult)
    //   ? searchResult
    //       .map((item, i) => `资料[${i + 1}]: ${item.title}, ` + item.content)
    //       .join('\n')
    //   : searchResult;

    // return result.choices[0].message;
  }

  // 产品定制agentSkill
  getProductSeriesStream(categoryId: string): Observable<any> {
    return new Observable((subscriber) => {
      this.getProductSeries(subscriber, categoryId);
    });
  }

  // 第一步：给用户返回指定产品的需求书地址、产品介绍和填写注意事项
  async getProductSeries(subscriber: Subscriber<any>, categoryId: string) {
    subscriber.next({
      data: JSON.stringify({
        type: 'progress',
        text: '正在获取产品系列信息',
      }),
    });
    const res = await this.ProductService.getproductSeries(categoryId);

    console.log('res', res);

    // 获取对应需求书的网络地址
    const url = await this.ossService.generatePresignedUrl(res.FromPath);

    console.log('url', url);

    subscriber.next({
      data: JSON.stringify({
        type: 'progress',
        text: '正在生成产品系列信息',
      }),
    });
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: 'system',
          content: `请根据该产品的需求书和对应的填写注意事项，
组织语言，向用户返回需求书网络地址、产品介绍、填写要求和注意事项，
并引导用户填写后上传需求书。

需求书网络地址：${url}
产品介绍：${res.introduction}
注意事项：${res.precautions}

在不影响内容完整性的前提下，尽量简洁明了。`,
        },
      ],
      stream: true,
    });

    let fullReply = '';
    for await (const chunk of response) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) {
        fullReply += text;
        console.log('产品系列信息:', text);
        subscriber.next({
          data: JSON.stringify({
            type: 'content',
            text,
          }),
        });
      }
    }

    subscriber.next({
      data: JSON.stringify({
        type: 'done',
        text: '',
      }),
    });
    subscriber.complete();
  }

  // 第二步：对用户上传的需求书进行针对性校验
  checkXlsxStream = (
    categoryId: string,
    sessionId: string,
    userId: string,
    file,
    chatcontent?: string,
    question?: string,
  ): Observable<any> => {
    return new Observable((subscriber) => {
      // 调用异步方法
      void this.checkXlsx(
        subscriber,
        question?.trim() ? question : '文档校验',
        categoryId,
        sessionId,
        chatcontent?.trim() ? chatcontent : null,
        userId,
        file,
      );
    });
  };

  async checkXlsx(
    subscriber: Subscriber<any>,
    question: string,
    categoryId: string,
    sessionId: string,
    chatcontent: string | null,
    userId: string,
    file,
  ) {
    try {
      // ==========================================
      // 第一部分：读取并处理历史对话
      // ==========================================

      const historylist = await this.prisma.chat.findMany({
        where: {
          sessionId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      // 判断是否为新会话
      const isNewSession = historylist.length === 0;

      // 只有新会话才保存第一步的产品介绍
      if (isNewSession && chatcontent) {
        await this.prisma.chat.create({
          data: {
            content: chatcontent,
            role: 'assistant',
            sessionId,
            userId,
          },
        });
      }

      // 只有用户确实提出了问题，才保存用户消息
      if (question) {
        await this.prisma.chat.create({
          data: {
            content: question,
            role: 'user',
            sessionId,
            userId,
          },
        });
      }

      // ==========================================
      // 第二部分：查询当前产品的校验文档
      // ==========================================

      const doc = await this.ProductService.getproductSeries(categoryId);

      subscriber.next({
        data: JSON.stringify({
          type: 'progress',
          text: `已查询${doc.name}的校验定制文档`,
        }),
      });

      // ==========================================
      // 第三部分：提取用户上传的需求书内容
      // ==========================================

      const result = await this.knowledgeService.extractText(file);

      console.log('提取的文件内容：', result);

      if (!result || !String(result).trim()) {
        throw new Error('未能从上传的文件中提取到有效内容');
      }

      subscriber.next({
        data: JSON.stringify({
          type: 'progress',
          text: '正在结构化需求书',
        }),
      });

      // ==========================================
      // 第四部分：调用大模型，将需求书结构化
      // ==========================================

      // 这里使用对象保存参考结构，后续修改字段更方便
      const referenceTemplate = {
        sheet名称: '拉绳传感器',

        产品技术要求: {
          产品类型: '倾角传感器',
          版本号: 'V1.6 20251120',
          客户名称: '',
          应用设备: '',
          产品型号: '',

          外观: {
            选项: ['DL-INC', 'DL-INS'],
            选择: '',
          },

          测量范围: {
            选项: ['090（±90°）', '180(±180°)', '360(0°~360°)', '其他（）'],
            选择: '',
          },

          测量方式: {
            选项: ['单轴（X）', '双轴（Y）'],
            选择: '',
          },

          '输出信号/协议': {
            选项: [
              'CANopen(CN)',
              'CANopenSafety(S)',
              '4-20MA(I1)',
              '20-4mA（I2）',
              '0-10V(V5) *',
              '0.5-4.5V(V1)',
              '0-5V(V3) *',
              '1-5V(V4) *',
              '2路4-20MA（2I）',
            ],
            选择: '',
          },

          倾角类型: {
            选项: ['静态型（T）', '动态型（D）'],
            选择: '',
          },

          电气接口: {
            选项: [
              'M12 A型5芯公头（M12C）默认',
              'M12 A型8芯公头(M12E)',
              '电缆出线XXXcm(LXXX)',
            ],
            选择: '',
          },

          M12连接器卡口: {
            选项: ['弯头连接器电缆朝左(默认)', '弯头连接器电缆朝右'],
            选择: '',
          },

          其他定制要求: '',
          客户要求: '无',

          '配件要求（单套）': {
            连接线类型: '五芯母头连接线：（线束单独销售）',

            '弯头/直头': {
              选项: ['弯头', '直头'],
              选择: '',
            },

            数量: {
              选项: ['数量:1', '数量:2', '数量:（）'],
              选择: '',
            },

            线长: {
              选项: ['线长:2000mm', '线长:290mm'],
              选择: '',
            },

            其他配件: '无',
          },
        },

        连接线常规物料: [
          {
            物料代码: 'D.5.L.0034-MB29100',
            物料名称: 'M12五芯连接器-弯头-母-A',
            规格型号: 'M12五芯连接器-弯头-母，线长290mm，5*0.5mm2',
          },
          {
            物料代码: 'D.5.L.0039-MB29100',
            物料名称: 'M12五芯连接器-直头-母-A',
            规格型号: 'M12五芯连接器-直头-母，线长290mm，5*0.5mm2',
          },
          {
            物料代码: 'D.5.L.0064-MB20205',
            物料名称: 'M12五芯连接器-直头-母-A-2M',
            规格型号: 'M12五芯连接器-直头-母，线长2000mm，5*0.5mm2',
          },
          {
            物料代码: 'D.5.L.0074-MB20205',
            物料名称: 'M12五芯连接器-弯头-母-A-2M',
            规格型号: 'M12五芯连接器-弯头-母，线长2000mm，5*0.5mm2',
          },
        ],

        变更历史: [
          {
            序: 1,
            变更原因: '增加“*作为非标产品，可定制”描述',
            拟制人: '谢知节',
            版本: 'V1.6',
            拟制日期: '2025年11月20日',
          },
        ],
      };

      const content = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `你是一个需求书结构化助手。

请根据用户上传的需求书内容，将其整理成结构化 JSON。

要求：
1. 严格根据原始文件内容提取信息，不要凭空编造。
2. 尽可能保留原始字段、参数、型号、物料代码和技术要求。
3. 参考示例的字段结构组织结果。
4. 未填写的字段保留为空字符串，或按照示例保留空的“选择”字段。
5. 如果文件内容中存在示例之外的重要字段，也需要保留。
6. 只返回合法 JSON，不要使用 Markdown 代码块，不要添加额外解释。

需求书原始内容：
${String(result)}

参考 JSON 结构：
${JSON.stringify(referenceTemplate, null, 2)}`,
          },
        ],
      });

      const structuredContent = content.choices[0]?.message?.content;

      if (!structuredContent?.trim()) {
        throw new Error('大模型未能生成有效的需求书结构化内容');
      }

      console.log('结构化后的需求书：', structuredContent);

      // ==========================================
      // 第五部分：构造本次校验请求的消息
      // ==========================================

      // 只将数据库中合法的 user / assistant 消息放进历史上下文
      const historyMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
        historylist
          .filter((msg) => msg.role === 'user' || msg.role === 'assistant')
          .map((msg) => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
          }));

      // 先构建 system 消息，其中包含本次需求书和校验标准
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: `你是一个专业的产品需求书校验助手。

请严格依据提供的校验文档判断需求书是否符合要求。

【校验文档内容】
${
  typeof doc.verificationDocuments === 'string'
    ? doc.verificationDocuments
    : JSON.stringify(doc.verificationDocuments)
}

【校验要求】
1. 按照校验文档逐项检查需求书。
2. 区分已填写的信息、未填写的信息和不符合要求的信息。
3. 不要将未填写的信息擅自视为已满足要求。
4. 不要凭空编造产品参数或校验规则。
5. 如果校验不通过，明确指出具体字段、问题原因和修改建议。
6. 如果校验通过，告知用户可以将需求书发送至 123321@qq.com，
   或拨打 400-123-4567 咨询。
7. 如果校验不通过，引导用户按照建议修改后重新上传。
8. 在不影响内容完整性的前提下，尽量简洁明了。`,
        },

        // 历史对话
        ...historyMessages,

        // 仅新会话补充产品介绍，避免重复追加
        ...(isNewSession && chatcontent
          ? [
              {
                role: 'assistant' as const,
                content: chatcontent,
              },
            ]
          : []),

        // 当前用户问题放在最后
        ...(question
          ? [
              {
                role: 'user' as const,
                content: `【需求书结构化内容】
${structuredContent}，用户的发送的内容是${question}`,
              },
            ]
          : [
              {
                role: 'user' as const,
                content: `【需求书结构化内容】
${structuredContent}`,
              },
            ]),
      ];

      // ==========================================
      // 第六部分：调用大模型，流式返回校验结果
      // ==========================================

      console.log('校验消息列表：', messages);
      subscriber.next({
        data: JSON.stringify({
          type: 'progress',
          text: '正在根据校验文档检查需求书',
        }),
      });

      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages,
        stream: true,
      });

      let total = '';

      for await (const chunk of stream) {
        const text = chunk.choices?.[0]?.delta?.content;

        if (text) {
          total += text;

          subscriber.next({
            data: JSON.stringify({
              type: 'content',
              text,
            }),
          });
        }
      }

      // ==========================================
      // 第七部分：先保存最终回答，再通知前端完成
      // ==========================================

      await this.prisma.chat.create({
        data: {
          content: total,
          role: 'assistant',
          sessionId,
          userId,
        },
      });

      // 完整回答已保存，最后再发送 done
      subscriber.next({
        data: JSON.stringify({
          type: 'done',
          text: '',
        }),
      });

      subscriber.complete();

      console.log('需求书最终校验结果：', total);
    } catch (error) {
      console.error('需求书校验失败：', error);

      // 将异常转换成 SSE 错误事件，让前端能够感知失败
      if (!subscriber.closed) {
        subscriber.next({
          data: JSON.stringify({
            type: 'error',
            text: '需求书校验失败，请检查文件后重试。',
          }),
        });

        subscriber.complete();
      }
    }
  }
}
