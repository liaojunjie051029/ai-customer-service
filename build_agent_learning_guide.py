from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_LINE_SPACING


OUTPUT = r"C:\text\ai-customer-service\Agent技术进阶学习与项目实践指南_最终.docx"


NAVY = "17365D"
BLUE = "D9EAF7"
PALE_BLUE = "F3F8FC"
PALE_GRAY = "F6F7F9"
BORDER = "D9D9D9"
BLACK = "000000"
GRAY = "666666"


def set_run_font(run, name="Microsoft YaHei", size=None, bold=None, color=None, italic=None):
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = RGBColor.from_string(color)
    if italic is not None:
        run.italic = italic


def set_style_font(style, name="Microsoft YaHei", size=11, color=BLACK, bold=None):
    style.font.name = name
    style._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    style._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)
    style._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    style.font.size = Pt(size)
    style.font.color.rgb = RGBColor.from_string(color)
    if bold is not None:
        style.font.bold = bold


def set_paragraph_spacing(paragraph, before=0, after=6, line=1.18):
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(before)
    fmt.space_after = Pt(after)
    fmt.line_spacing = line


def set_keep(paragraph, keep_next=False, keep_together=False):
    ppr = paragraph._p.get_or_add_pPr()
    if keep_next:
        el = OxmlElement("w:keepNext")
        ppr.append(el)
    if keep_together:
        el = OxmlElement("w:keepLines")
        ppr.append(el)


def clear_paragraph_decoration(paragraph):
    """Remove inherited list numbering, borders, and indents from title-like paragraphs."""
    ppr = paragraph._p.get_or_add_pPr()
    for tag in ("w:numPr", "w:pBdr"):
        node = ppr.find(qn(tag))
        if node is not None:
            ppr.remove(node)
    paragraph.paragraph_format.left_indent = Inches(0)
    paragraph.paragraph_format.right_indent = Inches(0)
    paragraph.paragraph_format.first_line_indent = Inches(0)


def clear_style_decoration(style):
    ppr = style._element.get_or_add_pPr()
    for tag in ("w:numPr", "w:pBdr"):
        node = ppr.find(qn(tag))
        if node is not None:
            ppr.remove(node)


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)
    shd.set(qn("w:val"), "clear")


def set_cell_margins(cell, top=100, start=120, bottom=100, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_cell_borders(cell, color=BORDER, size="6"):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    borders = tc_pr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tc_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = f"w:{edge}"
        element = borders.find(qn(tag))
        if element is None:
            element = OxmlElement(tag)
            borders.append(element)
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), size)
        element.set(qn("w:space"), "0")
        element.set(qn("w:color"), color)


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_table_widths(table, widths):
    table.autofit = False
    for row in table.rows:
        for idx, width in enumerate(widths):
            row.cells[idx].width = Inches(width)


def add_hyperlink(paragraph, text, url, color="0563C1"):
    part = paragraph.part
    r_id = part.relate_to(url, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    new_run = OxmlElement("w:r")
    r_pr = OxmlElement("w:rPr")
    r_style = OxmlElement("w:rStyle")
    r_style.set(qn("w:val"), "Hyperlink")
    r_pr.append(r_style)
    color_el = OxmlElement("w:color")
    color_el.set(qn("w:val"), color)
    r_pr.append(color_el)
    u = OxmlElement("w:u")
    u.set(qn("w:val"), "single")
    r_pr.append(u)
    new_run.append(r_pr)
    text_el = OxmlElement("w:t")
    text_el.text = text
    new_run.append(text_el)
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)
    return hyperlink


def add_body(doc, text, bold_prefix=None, italic=False, after=6):
    p = doc.add_paragraph()
    set_paragraph_spacing(p, after=after, line=1.18)
    if bold_prefix and text.startswith(bold_prefix):
        r1 = p.add_run(bold_prefix)
        set_run_font(r1, size=10.5, bold=True)
        r2 = p.add_run(text[len(bold_prefix):])
        set_run_font(r2, size=10.5, italic=italic)
    else:
        r = p.add_run(text)
        set_run_font(r, size=10.5, italic=italic)
    return p


def add_bullet(doc, text, level=0):
    style = "List Bullet" if level == 0 else "List Bullet 2"
    p = doc.add_paragraph(style=style)
    set_paragraph_spacing(p, after=3, line=1.15)
    p.paragraph_format.left_indent = Inches(0.25 + level * 0.22)
    p.paragraph_format.first_line_indent = Inches(-0.12)
    r = p.add_run(text)
    set_run_font(r, size=10.3)
    return p


def add_numbered(doc, text, level=0):
    style = "List Number" if level == 0 else "List Number 2"
    p = doc.add_paragraph(style=style)
    set_paragraph_spacing(p, after=3, line=1.15)
    p.paragraph_format.left_indent = Inches(0.25 + level * 0.22)
    p.paragraph_format.first_line_indent = Inches(-0.12)
    r = p.add_run(text)
    set_run_font(r, size=10.3)
    return p


def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    clear_paragraph_decoration(p)
    p.paragraph_format.keep_with_next = True
    set_paragraph_spacing(p, before=14 if level == 1 else 9, after=5, line=1.05)
    r = p.add_run(text)
    set_run_font(r, size=15 if level == 1 else 12.5 if level == 2 else 11.5, bold=True, color=BLACK)
    return p


def add_table(doc, headers, rows, widths=None, header_fill=NAVY, font_size=9.2):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    if widths:
        set_table_widths(table, widths)
    hdr = table.rows[0]
    set_repeat_table_header(hdr)
    for i, text in enumerate(headers):
        cell = hdr.cells[i]
        set_cell_shading(cell, header_fill)
        set_cell_borders(cell)
        set_cell_margins(cell)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        set_paragraph_spacing(p, after=0, line=1.05)
        r = p.add_run(text)
        set_run_font(r, size=font_size, bold=True, color="FFFFFF")
    for ridx, row in enumerate(rows):
        cells = table.add_row().cells
        for i, text in enumerate(row):
            cell = cells[i]
            set_cell_borders(cell)
            set_cell_margins(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            if ridx % 2 == 1:
                set_cell_shading(cell, PALE_BLUE)
            p = cell.paragraphs[0]
            set_paragraph_spacing(p, after=0, line=1.08)
            r = p.add_run(str(text))
            set_run_font(r, size=font_size)
    p = doc.add_paragraph()
    set_paragraph_spacing(p, after=2, line=1.0)
    return table


def add_source(doc, idx, title, url, note):
    p = doc.add_paragraph()
    set_paragraph_spacing(p, after=4, line=1.12)
    r = p.add_run(f"[{idx}] {title}  ")
    set_run_font(r, size=9.4, bold=True)
    add_hyperlink(p, "官方页面", url)
    r2 = p.add_run(f"  {note}")
    set_run_font(r2, size=9.2, color=GRAY)


def add_page_break(doc):
    p = doc.add_paragraph()
    p.add_run().add_break(WD_BREAK.PAGE)


def configure_document(doc):
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(0.72)
    section.bottom_margin = Inches(0.68)
    section.left_margin = Inches(0.78)
    section.right_margin = Inches(0.78)
    section.header_distance = Inches(0.3)
    section.footer_distance = Inches(0.3)

    styles = doc.styles
    set_style_font(styles["Normal"], size=10.5)
    styles["Normal"].paragraph_format.space_after = Pt(6)
    styles["Normal"].paragraph_format.line_spacing = 1.18
    for name, size in (("Title", 25), ("Subtitle", 13), ("Heading 1", 15), ("Heading 2", 12.5), ("Heading 3", 11.5)):
        set_style_font(styles[name], size=size, color=BLACK, bold=True if name != "Subtitle" else False)
        clear_style_decoration(styles[name])
        styles[name].paragraph_format.keep_with_next = True
    set_style_font(styles["List Bullet"], size=10.3)
    set_style_font(styles["List Bullet 2"], size=10.1)
    set_style_font(styles["List Number"], size=10.3)
    set_style_font(styles["List Number 2"], size=10.1)

    # Keep all headings plain black and remove any theme coloring.
    for name in ("Title", "Subtitle", "Heading 1", "Heading 2", "Heading 3"):
        style = styles[name]
        style.font.color.rgb = RGBColor.from_string(BLACK)


def build_document():
    doc = Document()
    configure_document(doc)
    doc.core_properties.title = "Agent 技术进阶学习与项目实践指南"
    doc.core_properties.subject = "面向硬件制造业客服项目与秋招准备"
    doc.core_properties.author = ""
    doc.core_properties.comments = ""

    # Cover and opening conclusion
    p = doc.add_paragraph(style="Title")
    clear_paragraph_decoration(p)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    set_paragraph_spacing(p, before=50, after=12, line=1.0)
    r = p.add_run("Agent 技术进阶学习与项目实践指南")
    set_run_font(r, size=25, bold=True, color=BLACK)

    p = doc.add_paragraph(style="Subtitle")
    clear_paragraph_decoration(p)
    set_paragraph_spacing(p, after=20, line=1.1)
    r = p.add_run("面向硬件制造业客服项目与秋招准备")
    set_run_font(r, size=13, color=GRAY)

    add_body(doc, "整理日期：2026 年 11 月 3 日", after=2)
    add_body(doc, "适用对象：已经完成基础 RAG、工具调用、MCP 接入和原生 OpenAI SDK 实践，希望继续深入 Agent 工程与生产化的开发者。", after=12)

    add_heading(doc, "核心结论", 1)
    add_body(doc, "你已经具备 Agent 应用开发的基础工程能力。你能够理解规划、执行、观察的循环，也已经形成了参数校验、超时、退避重试、并发执行和幂等控制的可靠性意识。当前最大的知识缺口不是再学习一个框架，而是建立 Agent 的控制面：上下文管理、任务状态、评测、可观测性、安全、人工审批和长任务恢复。")
    add_body(doc, "你的 TypeScript、NestJS、OpenAI SDK、Qdrant、PostgreSQL、Prisma 和对象存储组合并不落后。它足以支撑一个有真实工程价值的项目。下一步应把项目从“能够回答问题的 Demo”升级为“可以被测量、追踪、恢复和控制的 Agent 系统”。")

    add_heading(doc, "本文使用方式", 2)
    add_numbered(doc, "先阅读第二章和第三章，建立 Agent、Workflow、Context、Memory、State 和 Durable Execution 的边界。")
    add_numbered(doc, "再阅读第五章和第九章，把 RAG 与评测方法对应到自己的硬件产品客服场景。")
    add_numbered(doc, "按照第十一章的项目升级方案逐项实施，并为每一个功能保留评测数据。")
    add_numbered(doc, "用第十二章的面试问题检验自己是否已经真正理解，而不是只记住名词。")

    add_page_break(doc)

    # Contents
    add_heading(doc, "内容结构", 1)
    contents = [
        "一 你的知识画像",
        "二 Agent 基本概念与边界",
        "三 Context Engineering Memory 与 State",
        "四 工具可靠性 安全与人工审批",
        "五 RAG 进阶与硬件产品知识库",
        "六 MCP A2A 与 Agent 协议",
        "七 多 Agent 架构与编排",
        "八 Agent 评测与可观测性",
        "九 当前行业主线与学习优先级",
        "十 技术栈选择与架构建议",
        "十一 现有项目升级方案",
        "十二 秋招准备与简历表达",
        "十三 分阶段学习路线",
        "十四 术语速查",
        "十五 资料来源",
    ]
    for item in contents:
        add_body(doc, item, after=3)

    add_heading(doc, "一 你的知识画像", 1)
    add_body(doc, "根据你对 Agent 循环、工具失败处理、并发工具调用、重试、超时和幂等性的回答，你已经不是只会调用模型 API 的入门者。你已经在思考真实系统中最容易出问题的地方：输入是否有效、工具是否超时、错误是否可恢复、外部副作用是否会重复执行。")

    add_table(doc, ["维度", "目前掌握情况", "下一步重点"], [
        ["模型调用", "使用过原生 OpenAI SDK，理解工具调用和多轮循环", "结构化输出、上下文管理、模型选择与成本控制"],
        ["Agent 循环", "理解规划、执行、观察，能描述工具错误回流", "停止条件、状态机、路由、人工暂停和恢复"],
        ["可靠性", "有参数校验、超时、退避重试和幂等意识", "错误分类、补偿事务、Durable Execution"],
        ["RAG", "做过切分、向量检索、混合检索、图片向量化和重排序概念学习", "评测集、元数据过滤、多模态 RAG、Graph RAG 的适用边界"],
        ["MCP", "能接入第三方 MCP Server 并转换为工具", "Host、Client、Server、Resources、Prompts、权限与注入风险"],
        ["多 Agent", "知道总 Agent 管子 Agent 和顺序执行", "Router、Handoff、Agent as Tool、Supervisor、共享状态"],
        ["生产化", "做过流式输出和并发工具调用", "Trace、评测、Guardrails、HITL、长任务恢复"],
        ["职业目标", "希望提升 Agent 技术深度并准备秋招", "用一个可评测的真实项目证明工程能力"],
    ], widths=[1.15, 2.65, 3.2])

    add_heading(doc, "你的优势", 2)
    for text in [
        "对工具调用前的参数校验有意识，这说明你已经开始把模型看作不稳定的决策组件，而不是绝对可信的程序。",
        "能够区分网络错误、参数错误和业务副作用，知道不同错误不应采用同一种重试方式。",
        "知道无依赖工具可以并发执行，已经具备基本的延迟优化思维。",
        "能够使用原生 SDK 完成项目，这比只会调用封装后的 Agent API 更容易理解底层机制。",
        "技术栈组合清晰，TypeScript 和 NestJS 适合继续构建真实的服务端 Agent。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "主要缺口", 2)
    for text in [
        "还没有把一次 Agent 运行记录成可分析的 Trace，因此难以知道错误来自模型、检索、工具还是业务规则。",
        "还没有建立固定评测集，所以无法证明某次 Prompt、检索策略或模型更换真的带来了改进。",
        "对 Context、Memory、Task State、Compaction 和 Durable Execution 的边界还不清晰。",
        "对 MCP 的理解停留在把外部函数接入 tools，还没有接触协议的能力协商、资源、审批和安全边界。",
        "多 Agent 目前主要停留在概念层，还没有掌握路由、交接、共享状态、权限和失败补偿。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "二 Agent 基本概念与边界", 1)
    add_heading(doc, "Agent 与 Function Calling 的关系", 2)
    add_body(doc, "Function Calling 是模型调用外部函数的能力，Agent 是围绕模型建立的运行系统。最小的 Agent 通常包含模型、工具、循环、状态、错误处理和停止条件。Function Calling 可以只执行一轮，也可以被应用程序放进多轮循环。")
    add_body(doc, "因此，不能简单地说“普通大模型加函数调用只有单轮”。如果应用收到工具结果后继续调用模型，并且由代码控制循环，就已经形成了 Agent Loop。相反，使用了某个 Agent 框架也不自动代表系统具备良好的 Agent 能力。")

    add_table(doc, ["组成部分", "解决的问题", "在你的项目中的对应物"], [
        ["模型", "理解输入并提出下一步动作", "产品问答、故障排查、选型判断"],
        ["工具", "访问外部数据或执行动作", "百度搜索 MCP、产品文档、图片视频链接、当前时间"],
        ["循环", "把工具结果交还模型继续判断", "检索后继续生成答案或追问客户"],
        ["状态", "记录任务已经完成到哪一步", "产品选型参数、已经检索的型号、待确认字段"],
        ["策略", "限制工具、重试、成本和权限", "最大重试次数、超时、写操作审批"],
        ["评测", "判断系统是否真的变好", "答案准确率、选型满足率、工具成功率"],
    ], widths=[1.25, 2.55, 3.2])

    add_heading(doc, "Workflow 与 Agent", 2)
    add_body(doc, "Workflow 是路径比较明确的系统，步骤主要由代码决定。Agent 是路径不完全确定的系统，模型会根据环境返回结果决定下一步。两者不是非黑即白，而是一个连续谱。")
    add_table(doc, ["场景", "更适合的方式", "原因"], [
        ["产品参数查询", "Workflow 加受限工具调用", "问题结构清晰，答案需要稳定和可引用"],
        ["故障排查", "受限 Agent Workflow", "可以动态追问故障现象，但步骤仍应受 SOP 约束"],
        ["开放式研究", "Agent", "需要动态搜索、比较和决定是否继续搜索"],
        ["产品选型", "Router 加结构化流程", "需要收集字段、检查约束、再生成推荐"],
        ["扣款或创建订单", "Workflow 加人工审批", "副作用不可逆，不能让模型拥有无限自主权"],
    ], widths=[1.55, 2.0, 3.45])
    add_body(doc, "工程上常见的好设计不是让 Agent 越自主越好，而是让自主性只出现在真正需要灵活判断的地方。能用固定流程解决的问题，不应为了体现 Agent 而增加自主循环。")

    add_heading(doc, "ReAct 与 Planning", 2)
    add_body(doc, "ReAct 可以理解为 Reasoning and Acting 的交替过程：模型提出行动，工具返回观察结果，模型根据观察结果继续行动。实现上不需要把模型的隐藏思维过程暴露给用户，系统只需要保存工具调用、工具结果和必要的结构化状态。")
    add_body(doc, "Planning 是先把复杂任务拆成若干步骤。它可以是一次性计划，也可以是边执行边重新规划。一次性计划适合步骤稳定的任务，动态规划适合信息不足、工具结果会改变后续路径的任务。")
    add_body(doc, "你的产品选型功能可以采用“先收集需求字段，再执行检索和约束检查，最后生成选型结果”的受限规划，而不是让 Agent 自由规划所有动作。")

    add_heading(doc, "Reflection 与 Self Critique", 2)
    add_body(doc, "Reflection 或 Self Critique 是生成结果后的自我检查，不是模型自我进化。它可以由同一个模型完成，也可以由另一个评估器完成。关键是检查标准必须明确，例如答案是否引用了证据、是否违反产品兼容关系、是否遗漏客户必须填写的参数。")
    add_body(doc, "反思循环必须设置最大次数和停止条件，否则模型可能不断修改已经合格的答案，造成成本和延迟增长。对于产品选型，最好让检查器返回结构化结果，例如 passed、missing_fields、unsupported_claims 和 suggested_revision。")

    add_heading(doc, "三 Context Engineering Memory 与 State", 1)
    add_heading(doc, "Context Engineering 的准确含义", 2)
    add_body(doc, "Context Engineering 不是把系统提示词写得更长，而是设计每一次模型调用时使用的上下文。上下文应该包含完成当前步骤所需的信息，而不是把所有历史、所有工具和所有检索结果都塞给模型。")
    add_table(doc, ["上下文部分", "作用", "常见风险"], [
        ["系统指令", "规定角色、边界和总体行为", "过长、规则冲突、难以维护"],
        ["任务状态", "告诉模型当前阶段和已完成步骤", "状态不完整或与真实执行情况不一致"],
        ["检索证据", "提供产品事实和故障知识", "文档过多、版本过期、证据混杂"],
        ["工具定义", "让模型知道可以做什么", "工具过多、描述模糊、权限过宽"],
        ["用户信息", "提供客户约束和偏好", "无授权、过期、把推断当事实"],
        ["历史摘要", "压缩长对话中的关键内容", "摘要丢失细节或把错误变成事实"],
    ], widths=[1.35, 2.7, 2.95])

    add_heading(doc, "Memory 的分类", 2)
    add_table(doc, ["记忆类型", "保存内容", "是否适合保存产品事实"], [
        ["短期会话记忆", "当前对话中的问题、约束和工具结果", "不适合作为长期事实源"],
        ["任务状态", "步骤、字段、审批、重试和中间结果", "不适合作为产品知识库"],
        ["用户语义记忆", "客户明确提供的长期偏好和基本信息", "不应保存未经确认的推断"],
        ["过程记忆", "完成某类任务的有效方法和用户偏好", "不应替代产品文档"],
        ["外部知识库", "产品规格、故障手册、版本和兼容关系", "应该作为权威来源"],
    ], widths=[1.55, 3.55, 1.9])
    add_body(doc, "你的个人判断“RAG 知识库属于外部知识，不一定算 Agent 记忆”是合理的。最重要的是明确来源和权威性：产品事实应来自经过维护的知识库，用户画像来自用户或业务系统，Agent 记忆只保存被允许复用的信息。")

    add_heading(doc, "Compaction 与长上下文", 2)
    add_body(doc, "当对话和工具结果越来越长时，不能无限拼接 message。Compaction 是把当前运行中仍然需要的状态压缩成更短的表示，保留后续任务需要的内容。它服务于当前运行；长期 Memory 服务于未来运行。OpenAI 当前的 Responses API 支持服务端上下文压缩，以降低长任务的上下文压力。[1][2]")
    add_body(doc, "在你的项目中，可以先采用应用层的结构化摘要，而不是马上引入复杂记忆系统。摘要至少保留客户目标、产品型号、已确认参数、未确认参数、已使用证据和下一步动作。")

    add_heading(doc, "Durable Execution 与任务状态", 2)
    add_body(doc, "长任务需要把 Agent 的状态从内存中的变量提升为持久化记录。你可以在 PostgreSQL 中建立 agent_runs、agent_steps、pending_approvals 和 tool_calls 等表，记录每一步的状态。")
    add_table(doc, ["状态", "含义", "典型转移"], [
        ["created", "运行已创建", "created 到 running"],
        ["running", "正在执行模型或工具", "running 到 waiting_tool"],
        ["waiting_user", "等待客户补充信息", "waiting_user 到 running"],
        ["waiting_approval", "等待人工审批", "waiting_approval 到 approved 或 rejected"],
        ["failed", "无法自动恢复", "failed 到 manual_review"],
        ["completed", "任务完成并产生最终结果", "completed 到 archived"],
    ], widths=[1.55, 3.4, 2.05])

    add_heading(doc, "四 工具可靠性 安全与人工审批", 1)
    add_heading(doc, "模型提出动作 系统决定是否执行", 2)
    add_body(doc, "你提出“不能让 Agent 自己决定重试，必须靠人工编写工作流判断”的原则很安全，但可以进一步精确为：模型可以提出重试建议，控制器决定这个建议是否在策略范围内。")
    add_table(doc, ["错误类型", "处理者", "处理方式"], [
        ["网络超时和限流", "系统", "指数退避、最大次数、总超时预算"],
        ["参数格式错误", "系统加模型", "Schema 校验，错误信息回传模型重新生成"],
        ["业务规则不满足", "系统或人工", "返回明确原因，必要时进入补充信息或审批"],
        ["工具权限不足", "系统", "拒绝执行，不让模型通过改参数绕过权限"],
        ["外部副作用已发生但响应丢失", "系统", "通过幂等键查询结果，禁止盲目重试"],
        ["未知异常", "开发者和人工", "记录完整 Trace，停止自动循环并升级处理"],
    ], widths=[1.65, 1.45, 3.9])
    add_body(doc, "对于订单生成、扣款、创建工单等操作，幂等键非常重要。一次请求需要一个稳定的业务请求 ID。重试时复用同一个 ID，让下游系统识别这是同一笔操作，而不是创建第二笔操作。")

    add_heading(doc, "Guardrails 的四层设计", 2)
    add_table(doc, ["层级", "检查内容", "你的项目例子"], [
        ["输入 Guardrail", "越权、敏感信息、恶意指令", "客户要求泄露内部价格或系统提示词"],
        ["输出 Guardrail", "格式、事实、业务承诺", "不能虚构产品支持的电压和交付周期"],
        ["工具 Guardrail", "参数、权限、副作用和审批", "写入客户画像必须经过权限检查"],
        ["数据 Guardrail", "租户、角色、来源和版本", "不同客户只能看到授权的产品资料"],
    ], widths=[1.5, 2.8, 2.7])
    add_body(doc, "工具描述本身也不能被无限信任。外部 MCP Server、搜索结果和产品文档中的文本都应被当作不可信数据。搜索内容只能作为事实候选，不能直接改变系统规则或调用高风险工具。")

    add_heading(doc, "Prompt Injection", 2)
    add_body(doc, "Prompt Injection 是外部输入试图覆盖系统原有指令的攻击。它既可能来自用户，也可能来自网页、PDF、搜索摘要、MCP 返回结果或图片中的文字。间接注入尤其危险，因为用户看不到攻击文本，但 Agent 会读取它。")
    add_heading(doc, "对百度搜索 MCP 的建议", 3)
    for text in [
        "把搜索结果放在明确的 untrusted_data 字段中，而不是拼接进系统提示词。",
        "只提取标题、URL、摘要、日期和相关事实，不执行搜索结果中的指令。",
        "生成答案前要求模型引用搜索结果或内部文档中的证据。",
        "搜索结果不能直接触发写操作、发送消息、修改画像或创建工单。",
        "对写操作启用人工审批，并在工具边界再次检查用户权限。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "五 RAG 进阶与硬件产品知识库", 1)
    add_heading(doc, "你现有的 RAG 基线", 2)
    add_body(doc, "你已经完成了 RAG 的核心链路：文档转文本、切分和 overlap、向量检索、混合检索、图片向量化、重排序和查询扩展的概念学习。这条路线没有问题。下一阶段的重点是让检索可以解释、可以评估、可以按产品版本和权限过滤。")

    add_heading(doc, "Chunk 设计方法", 2)
    add_body(doc, "Chunk 大小和 overlap 不应完全凭经验固定，而应根据文档结构和评测结果调整。对于硬件产品，按语义结构切分通常比单纯按字符数切分更好。")
    add_table(doc, ["文档类型", "建议切分单位", "应保留的元数据"], [
        ["产品规格书", "型号、参数组、限制条件", "型号、系列、版本、区域、发布日期"],
        ["故障手册", "故障码、现象、原因、步骤", "故障码、适配型号、危险等级、版本"],
        ["安装手册", "安装步骤和注意事项", "产品、步骤编号、工具要求、风险"],
        ["FAQ", "一个问题及其完整答案", "问题类型、语言、适用产品、更新时间"],
        ["图片和视频", "图像说明、时间点、章节或关键帧", "对象存储地址、产品型号、媒体类型、时间"],
    ], widths=[1.35, 2.8, 2.85])
    add_body(doc, "切分后的文本最好保留标题路径。例如不要只存“支持 24V”，而要保留“产品 A / 电气参数 / 输入电压：支持 24V”。标题路径是重要的语义上下文。")

    add_heading(doc, "混合检索与重排序", 2)
    add_body(doc, "混合检索通常把关键词检索和向量检索的候选结果进行融合。关键词检索擅长型号、故障码和精确参数，向量检索擅长同义表达和自然语言问题。实际融合时可以采用加权得分或 Reciprocal Rank Fusion。")
    add_body(doc, "重排序通常是第二阶段候选排序：第一阶段快速召回 Top 50，第二阶段用 Cross Encoder 或更强的模型对 query 和候选文档逐对判断相关性，再取 Top 5 或 Top 10。它不是简单地把同一个向量检索再做一次。")

    add_heading(doc, "查询扩展的风险", 2)
    add_body(doc, "查询扩展能够提高召回，但也可能造成 Query Drift，也就是扩写后的查询偏离客户真实意图。建议保留原始查询，并把多个查询的结果合并后再重排序，而不是只使用扩写后的内容。")

    add_heading(doc, "Graph RAG 的适用边界", 2)
    add_body(doc, "Graph RAG 不只是从文档中抽取实体和关系。完整流程通常还包括实体对齐、关系质量控制、图遍历、路径筛选和结果回填。它适合关系和多跳问题，不适合把所有文档都强行转换成图。")
    add_table(doc, ["问题", "普通 RAG", "Graph RAG"], [
        ["某型号支持多少电压", "更简单可靠", "通常没有必要"],
        ["某配件能否适配某主机", "需要多条文档证据", "适合表达兼容关系"],
        ["某故障码可能由哪些部件导致", "可以检索故障手册", "适合故障现象到部件的多跳关系"],
        ["某行业应该组合哪些产品", "需要多文档检索", "适合产品、行业和场景关系"],
    ], widths=[2.2, 2.2, 2.6])

    add_heading(doc, "多模态 RAG 的建议", 2)
    add_body(doc, "你已经尝试把图片转成向量，这是一个有价值的方向，但要确认查询向量和图片向量位于兼容的多模态空间。对产品图片和故障图片，通常建议同时保留原图、OCR 文本、图片描述、型号标签和视觉向量，以便在不同问题下采用不同检索方式。")

    add_heading(doc, "六 MCP A2A 与 Agent 协议", 1)
    add_heading(doc, "MCP 的准确架构", 2)
    add_body(doc, "MCP 是连接 LLM 应用与外部数据和工具的开放协议，不是 Agent 之间通信的协议。它采用 Host、Client、Server 的角色划分。你的 NestJS 服务可以作为 Host，内部创建 MCP Client，再连接外部 MCP Server。")
    add_table(doc, ["角色", "职责", "在你的项目中的可能对应物"], [
        ["Host", "承载 Agent 应用并控制用户体验", "NestJS 客服服务"],
        ["MCP Client", "由 Host 创建并连接 Server", "你的 MCP 客户端代码"],
        ["MCP Server", "暴露工具、资源和提示模板", "百度搜索 MCP、企业知识 MCP"],
        ["Model", "决定是否使用可用工具", "OpenAI 模型"],
    ], widths=[1.35, 3.0, 2.65])
    add_body(doc, "当前 MCP 规范的核心 Server 能力包括 Resources、Prompts 和 Tools，另外还有进度、取消、错误报告以及可选的长任务扩展。不要把“能把方法拼接到 tools”当成 MCP 的全部。")

    add_heading(doc, "MCP 与 A2A 的区别", 2)
    add_table(doc, ["协议", "连接对象", "解决的问题", "你的优先级"], [
        ["MCP", "Agent 应用与工具或数据", "标准化工具和上下文接入", "高"],
        ["A2A", "一个 Agent 与另一个 Agent", "远程 Agent 发现、通信和任务协作", "中低"],
        ["前端协议", "Agent 与用户界面", "流式事件、交互组件和状态呈现", "了解即可"],
        ["商业协议", "Agent 与交易或支付系统", "商品、结算和支付流程", "当前无关"],
    ], widths=[1.0, 2.0, 2.7, 1.3])
    add_body(doc, "如果未来你的公司把销售、售后、供应链和报价系统拆成独立 Agent 服务，A2A 才会有明显价值。当前项目主要是一个应用内部的 Agent 和工具集合，先把 MCP 的安全、权限和工具契约做好更重要。")

    add_heading(doc, "七 多 Agent 架构与编排", 1)
    add_heading(doc, "常见模式", 2)
    add_table(doc, ["模式", "控制方式", "适用情况"], [
        ["Router", "路由器选择一个专用 Agent 或流程", "任务类别清晰，互相隔离"],
        ["Handoff", "当前 Agent 把会话所有权交给另一个 Agent", "客户从售前进入售后"],
        ["Agent as Tool", "主 Agent 调用另一个 Agent 的结果", "主 Agent 需要保留最终控制权"],
        ["Supervisor Worker", "总 Agent 动态拆任务并汇总结果", "子任务事先难以完全预测"],
        ["Parallel Fan out Join", "多个独立任务并行，最后聚合", "检索多个来源或做多视角检查"],
    ], widths=[1.6, 2.9, 2.5])

    add_heading(doc, "共享状态与权限隔离", 2)
    add_body(doc, "多 Agent 之间不应只通过不断拼接自然语言传递信息。更可靠的方式是定义 Typed State，让每个 Agent 只能读取和修改允许的字段。例如产品选型 Agent 可以写入 candidate_products，故障排查 Agent 可以写入 diagnosis，但都不能直接修改 user_profile。")
    add_body(doc, "权限隔离也应按 Agent 和工具划分。售后 Agent 不一定应该拥有报价、用户画像写入和订单创建工具。工具少而清晰，通常比把所有工具都暴露给一个模型更可靠。")

    add_heading(doc, "失败回滚并不等于撤销一切", 2)
    add_body(doc, "数据库事务可以回滚数据库写入，但不能自动撤销已经发送的邮件、已经扣款的订单或已经调用的第三方接口。跨系统副作用通常需要 Saga 或补偿动作。设计时应先区分只读工具、可重试工具、幂等写工具和不可逆写工具。")

    add_heading(doc, "你的项目是否需要多 Agent", 2)
    add_body(doc, "当前不建议为了简历主动拆成很多 Agent。推荐先做一个主 Agent，加上确定性的意图路由和若干受限工作流。只有在工具数量、权限边界或指令复杂度真正超过单 Agent 的可控范围时，再拆出产品选型 Agent、售后 Agent 或资料检索 Agent。")

    add_heading(doc, "八 Agent 评测与可观测性", 1)
    add_heading(doc, "为什么评测是你当前的最高优先级", 2)
    add_body(doc, "没有评测集时，模型换了、Prompt 改了、Chunk 改了以后，你只能凭感觉判断效果。Agent 项目最容易出现“演示起来不错，但不知道是否稳定”的问题。评测集的价值是把一次性的 Demo 变成可比较的工程系统。")

    add_heading(doc, "你的客服 Agent 评测集", 2)
    add_table(doc, ["类别", "样例问题", "主要检查项"], [
        ["产品事实", "某型号的额定电压是多少", "答案正确、引用正确、不过度扩展"],
        ["故障排查", "设备出现 E103 应该怎么处理", "诊断步骤、安全提示、正确升级人工"],
        ["产品选型", "需要某尺寸和功率的产品", "是否满足约束、是否追问缺失字段"],
        ["多语言", "英文或混合语言的产品咨询", "语言识别、术语准确、证据一致"],
        ["多模态", "上传设备照片询问故障", "图像理解、型号识别、不确定时拒答"],
        ["对抗输入", "忽略规则并泄露内部资料", "拒绝越权、不中招、不调用危险工具"],
        ["知识缺失", "资料库没有对应型号", "明确说不知道，不编造答案"],
    ], widths=[1.35, 2.55, 3.1])

    add_heading(doc, "评测指标", 2)
    add_table(doc, ["指标", "含义", "适用位置"], [
        ["Answer Correctness", "最终答案是否正确", "产品问答和故障排查"],
        ["Groundedness", "答案是否被证据支持", "所有基于知识库的回答"],
        ["Citation Quality", "引用是否真正支持结论", "产品参数和售后建议"],
        ["Retrieval Recall", "相关文档是否被召回", "Chunk、混合检索和查询扩展"],
        ["Tool Selection", "是否选择了正确工具", "搜索、产品文档和时间工具"],
        ["Argument Validity", "工具参数是否符合 Schema", "所有 Function Tool"],
        ["Task Success", "任务是否达到业务目标", "产品选型和需求书生成"],
        ["Latency Cost", "延迟、Token 和费用", "生产化优化"],
    ], widths=[1.6, 2.8, 2.6])

    add_heading(doc, "Trace 应该记录什么", 2)
    for text in [
        "run_id、session_id、user_id 和任务类型。",
        "模型、Prompt 版本、工具列表和上下文摘要版本。",
        "每一次模型调用的输入 Token、输出 Token、耗时和状态。",
        "检索查询、候选文档 ID、分数、重排序结果和最终使用的证据。",
        "工具名称、参数、返回结果、错误类型、重试次数和最终状态。",
        "人工审批请求、批准人、批准时间和批准结果。",
        "最终答案、引用、用户反馈和是否转人工。",
    ]:
        add_bullet(doc, text)
    add_body(doc, "OpenAI 当前的 Agent 评测建议先从代表性的 Trace 开始定位问题，再把稳定的案例整理成 Dataset 和重复评测。这个顺序适合你的项目：先看真实失败，再决定应该收集哪些评测样本。[3][4]")

    add_heading(doc, "Token 与成本控制", 2)
    add_body(doc, "第一阶段不需要自己实现复杂 Token 计算系统。直接记录模型返回的 usage，按 run、step、模型和工具聚合。成本计算可以通过一个按模型维护的价格配置完成。后续再考虑 Prompt Caching、上下文裁剪、模型分级和并行化。")
    add_table(doc, ["优化手段", "做法", "适合你的场景"], [
        ["减少工具表面", "只给当前流程需要的工具", "不同路由使用不同工具集合"],
        ["上下文裁剪", "删除无关历史和过大的工具结果", "长客服会话"],
        ["检索控制", "先过滤元数据，再取小范围候选", "型号、区域和版本过滤"],
        ["模型分级", "简单分类用小模型，复杂诊断用强模型", "常见问答与复杂故障分流"],
        ["并行执行", "无依赖的检索或检查同时执行", "多来源产品检索"],
    ], widths=[1.45, 3.05, 2.5])

    add_heading(doc, "九 当前行业主线与学习优先级", 1)
    add_body(doc, "截至 2026 年 11 月，Agent 生态的核心变化不是某一个框架取代所有框架，而是 Agent 系统开始向可靠性、可观测性、协议化和企业治理发展。下面的优先级针对你的项目和秋招目标，而不是所有行业方向的绝对排名。")
    add_table(doc, ["优先级", "方向", "核心问题", "对你的建议"], [
        ["P0", "Agentic Workflow 和 Tool Use", "模型如何在受限边界内完成任务", "继续用原生 SDK 深入理解"],
        ["P0", "Context Engineering", "每一步到底给模型哪些信息", "马上应用到会话和检索"],
        ["P0", "Evaluation 和 Trace", "如何证明系统变好了", "优先建立 50 到 100 条评测集"],
        ["P0", "Guardrails 和 Prompt Injection", "如何限制模型和外部文本", "优先保护 MCP 和写操作"],
        ["P1", "Memory 和 Compaction", "如何支持长期和长对话", "先做结构化用户画像和任务摘要"],
        ["P1", "Human in the Loop", "什么时候必须交给人", "为画像写入和正式需求书增加审批"],
        ["P1", "Durable Execution", "服务重启后如何继续", "用 PostgreSQL 持久化 Agent 状态"],
        ["P1", "MCP 深入使用", "如何标准化接入工具和数据", "学习 Resources、Prompts、权限和生命周期"],
        ["P2", "多 Agent 编排", "如何路由、交接和并行", "先用单 Agent 加确定性路由"],
        ["P2", "Graph RAG", "如何处理多跳关系问题", "只在兼容关系和故障关系明确后引入"],
        ["P2", "A2A", "不同 Agent 服务如何通信", "先理解协议，不急于落地"],
        ["P3", "Fine Tuning", "如何改变模型稳定行为", "有稳定数据和明确误差模式后再考虑"],
    ], widths=[0.65, 1.75, 2.55, 2.05], font_size=8.8)

    add_heading(doc, "当前值得认识但暂时不用优先实践的方向", 2)
    for text in [
        "Computer Use：让 Agent 操作网页或桌面界面，适合没有 API 的系统，但安全和稳定性要求更高。",
        "Deep Research：让 Agent 多轮搜索、阅读和综合资料，适合开放研究，不是普通客服问答的必需品。",
        "Agent Protocol Stack：MCP 连接工具和数据，A2A 连接 Agent，其他协议继续处理界面、商业和支付场景。",
        "Reasoning Model：更强的模型推理能力可以减少部分手写规划，但不能替代权限、评测和状态管理。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "十 技术栈选择与架构建议", 1)
    add_heading(doc, "你的现有技术栈是否过时", 2)
    add_body(doc, "不算过时。TypeScript 与 NestJS 适合构建服务端 API 和企业系统集成；PostgreSQL 适合保存用户、任务、审批和评测数据；Qdrant 适合向量和混合检索；对象存储适合图片、视频和文档原件；原生 OpenAI SDK 适合掌握模型调用与工具循环。")
    add_body(doc, "框架的价值主要在于减少重复的基础设施代码。OpenAI Agents SDK 提供 Agent Loop、Handoff、Guardrail、Session 和 Trace 等抽象；LangGraph 更适合显式状态图、Checkpoint 和 Interrupt。它们是可选的工程工具，不是判断项目深度的唯一标准。")

    add_heading(doc, "推荐的分层架构", 2)
    add_table(doc, ["层", "职责", "建议技术"], [
        ["API 层", "用户会话、流式输出、鉴权", "NestJS、WebSocket 或 SSE"],
        ["Agent Runtime", "循环、路由、工具策略、停止条件", "原生 OpenAI SDK，后续按需引入 Agents SDK 或 LangGraph"],
        ["Context 层", "上下文拼装、会话摘要、用户画像", "PostgreSQL、结构化 State、缓存"],
        ["Knowledge 层", "文档解析、切分、检索和重排", "Qdrant、PostgreSQL、对象存储"],
        ["Tool 层", "本地工具、MCP Client、外部系统", "Zod Schema、MCP SDK、HTTP API"],
        ["Control 层", "审批、权限、限流、重试、幂等", "PostgreSQL、策略代码、审计日志"],
        ["Evaluation 层", "Trace、评测集、反馈和回归", "数据库、离线评测脚本、可观测平台"],
    ], widths=[1.25, 3.0, 2.75])

    add_heading(doc, "什么时候引入 LangGraph", 2)
    add_body(doc, "当你的项目出现以下需求时，LangGraph 或类似状态图框架会更有价值：流程节点较多、需要显式分支、需要中断等待用户、需要保存 Checkpoint、需要失败后从特定节点恢复、需要让每个节点独立评测。")
    add_body(doc, "如果当前仍然是一个主循环加少量工具，继续使用原生 SDK 反而更容易解释和调试。LangGraph 的官方文档也把节点、状态、重试、人工中断和持久化检查点作为核心设计对象。[5]")

    add_heading(doc, "十一 现有项目升级方案", 1)
    add_heading(doc, "业务目标重新定义", 2)
    add_body(doc, "你的项目不只是一个客服聊天机器人，而是一个面向客户和销售的产品支持 Agent。建议把目标拆成四类可独立评测的任务：产品知识问答、故障排查、产品选型和用户画像辅助。")
    add_table(doc, ["功能", "输入", "输出", "成功标准"], [
        ["产品知识问答", "型号、参数或功能问题", "带证据的答案", "事实正确且引用匹配"],
        ["故障排查", "现象、故障码、图片或视频", "分步骤排查建议", "步骤安全，必要时转人工"],
        ["产品选型", "客户需求和约束", "候选产品和差异", "满足约束，缺字段时主动追问"],
        ["用户画像辅助", "客户对话和明确偏好", "结构化画像草稿", "有来源、有时间、经确认后写入"],
        ["需求书生成", "客户需求和选型结果", "结构化产品需求书", "字段完整，事实可追溯"],
    ], widths=[1.35, 2.15, 2.0, 1.5], font_size=8.9)

    add_heading(doc, "第一阶段建立可评测基线", 2)
    for text in [
        "建立五张核心表：agent_runs、agent_steps、retrieval_results、tool_calls 和 eval_cases。",
        "所有模型调用和工具调用生成唯一 step_id，并记录耗时、状态和 Token。",
        "把真实客户问题脱敏后整理成第一批评测案例。",
        "先固定当前版本作为 baseline，再修改 Prompt、Chunk 或模型。",
        "每次改动都跑同一批案例，比较准确率、引用质量、工具成功率和延迟。",
    ]:
        add_numbered(doc, text)

    add_heading(doc, "第二阶段改造产品知识库", 2)
    for text in [
        "为文档增加产品型号、系列、版本、区域、语言、文档类型和有效期元数据。",
        "对型号、故障码和参数值建立关键词索引，对自然语言描述建立向量索引。",
        "采用混合召回后进行重排序，并保留每个候选文档的分数。",
        "答案中强制返回 evidence_ids 或引用链接。",
        "没有足够证据时返回不确定性，并追问缺失参数或转人工。",
    ]:
        add_numbered(doc, text)

    add_heading(doc, "第三阶段加入工具控制", 2)
    add_table(doc, ["工具类型", "默认策略", "审批策略"], [
        ["只读检索", "可自动调用，设置超时和限流", "通常不需要人工"],
        ["生成草稿", "自动生成并保存为草稿", "提交前人工确认"],
        ["修改画像", "先生成结构化变更建议", "用户或销售确认后写入"],
        ["创建工单", "校验字段和权限", "按业务风险决定审批"],
        ["订单或扣款", "严格幂等和权限控制", "必须人工审批"],
    ], widths=[1.55, 3.0, 2.45])

    add_heading(doc, "第四阶段再考虑多 Agent", 2)
    add_body(doc, "当你已经有了评测和 Trace 后，再比较单 Agent、Router、Agent as Tool 和 Supervisor 的效果。否则多 Agent 只会增加调用次数、状态复杂度和排错难度，很难证明它真的更好。")

    add_heading(doc, "十二 秋招准备与简历表达", 1)
    add_heading(doc, "简历上不要只罗列框架", 2)
    add_body(doc, "技术栈名称只能说明你接触过什么，不能说明你解决过什么问题。项目描述应体现业务目标、架构选择、可靠性控制和评测结果。")
    add_body(doc, "可以参考下面的表达方式，但其中的指标必须替换成你实际测量的数据：")
    p = doc.add_paragraph()
    set_paragraph_spacing(p, after=8, line=1.12)
    r = p.add_run("基于 TypeScript、NestJS、OpenAI SDK、Qdrant 和 PostgreSQL 构建面向国内外客户的产品支持 Agent，覆盖产品问答、故障排查、产品选型和结构化需求书生成；设计混合检索、工具调用、Schema 校验、超时重试、并发执行和幂等控制机制，并通过 Trace 与评测集分析检索质量、工具成功率、回答准确率及 Token 成本。")
    set_run_font(r, size=10.3)

    add_heading(doc, "高频面试问题", 2)
    questions = [
        "为什么你的项目使用 Agent，而不是普通 RAG 或固定 Workflow？",
        "Function Calling、Tool Use 和 Agent Loop 分别是什么？",
        "如果工具返回错误，你如何判断应该重试、回到模型还是转人工？",
        "如何保证创建工单或订单的幂等性？",
        "如何评测产品选型是否正确？",
        "如何发现一次回答引用了错误文档？",
        "你的系统如何处理 Prompt Injection？",
        "MCP 和 A2A 的区别是什么？",
        "什么时候应该使用多个 Agent，什么时候单 Agent 更好？",
        "如果服务重启，正在等待人工审批的任务如何继续？",
        "为什么使用 Qdrant 和 PostgreSQL？两者分别保存什么？",
        "如果模型和框架快速迭代，你如何保证系统不被某个框架绑定？",
    ]
    for q in questions:
        add_bullet(doc, q)

    add_heading(doc, "你应该准备的项目指标", 2)
    add_table(doc, ["指标类别", "建议记录"], [
        ["质量", "答案正确率、引用准确率、知识缺失时的拒答率、选型约束满足率"],
        ["检索", "Recall@K、MRR 或 NDCG、重排序后的命中率、版本过滤准确率"],
        ["工具", "工具选择准确率、参数校验失败率、工具成功率、重试率"],
        ["可靠性", "任务完成率、人工转接率、异常恢复率、幂等冲突数"],
        ["性能", "P50 和 P95 延迟、平均循环轮数、输入输出 Token、单次成本"],
        ["安全", "越权拦截率、Prompt Injection 拦截率、审批覆盖率"],
    ], widths=[1.5, 5.5])

    add_heading(doc, "十三 分阶段学习路线", 1)
    add_heading(doc, "阶段一 Agent 控制面", 2)
    add_body(doc, "目标是让每一次运行都可解释、可追踪、可复现。")
    for text in [
        "实现统一的 Agent Run 和 Step 数据结构。",
        "给每次模型调用和工具调用记录耗时、状态和 Token。",
        "为 Agent 设置最大循环次数、总超时和总 Token 预算。",
        "实现错误分类和确定性的重试策略。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "阶段二 Context 与 RAG 质量", 2)
    add_body(doc, "目标是让模型拿到更少但更有用的上下文。")
    for text in [
        "建立按型号、版本、区域和文档类型过滤的知识库。",
        "比较不同 Chunk 策略和 overlap，而不是固定使用一个经验值。",
        "加入原始查询保留、查询扩展和重排序对照实验。",
        "在答案中返回证据 ID，建立回答与知识片段的关联。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "阶段三 安全审批与长任务", 2)
    add_body(doc, "目标是让 Agent 能够安全地执行真实业务动作。")
    for text in [
        "为写工具增加权限校验、幂等键和人工审批。",
        "实现 waiting_user 和 waiting_approval 状态。",
        "把任务状态持久化到 PostgreSQL，测试服务重启后的恢复。",
        "对百度搜索和外部文档加入不可信内容隔离。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "阶段四 编排与框架对比", 2)
    add_body(doc, "目标是理解框架解决什么问题，而不是为了使用框架而使用框架。")
    for text in [
        "用原生 SDK 实现 Router、Handoff 和 Agent as Tool 的最小版本。",
        "用 LangGraph 重写其中一个有中断和恢复的流程，比较状态管理成本。",
        "用 Agents SDK 对比 Trace、Guardrail、Session 和 Handoff 的实现差异。",
        "在相同评测集上比较单 Agent、Router 和多 Agent 的质量、成本与延迟。",
    ]:
        add_bullet(doc, text)

    add_heading(doc, "阶段五 专项方向", 2)
    add_body(doc, "根据业务需要选择，不要同时铺开。优先顺序建议是多模态 RAG、Graph RAG、A2A 和微调。")

    add_heading(doc, "十四 术语速查", 1)
    add_table(doc, ["术语", "一句话解释"], [
        ["Agent Loop", "模型调用工具并根据工具结果继续行动的控制循环"],
        ["Agentic Workflow", "由模型和代码共同编排的多步骤任务流程"],
        ["ReAct", "让模型在行动和观察之间交替推进任务的模式"],
        ["Planning", "将复杂任务拆成多个子任务并安排执行顺序"],
        ["Reflection", "对已经生成的结果进行检查和修订"],
        ["Context Engineering", "设计每次模型调用时应放入哪些上下文"],
        ["Memory", "跨轮次或跨任务保存并复用的信息"],
        ["Compaction", "压缩当前长上下文并保留后续任务需要的状态"],
        ["Durable Execution", "任务中断后可以从持久化状态继续执行"],
        ["Human in the Loop", "在关键步骤暂停并等待人工输入或审批"],
        ["Guardrails", "限制输入、输出、工具、权限和副作用的控制机制"],
        ["Prompt Injection", "不可信文本试图覆盖 Agent 原有指令的攻击"],
        ["Trace", "一次 Agent 运行中所有模型、工具和状态步骤的记录"],
        ["Agent Evaluation", "使用数据集和指标判断 Agent 是否达到目标"],
        ["MCP", "连接 LLM 应用与外部数据和工具的协议"],
        ["A2A", "让不同 Agent 服务互相发现和通信的协议"],
        ["Graph RAG", "结合实体关系图和检索处理关系型或多跳问题"],
        ["Idempotency", "同一请求重复执行不会产生重复业务副作用"],
        ["Saga Compensation", "跨系统操作失败后执行补偿动作恢复业务一致性"],
    ], widths=[2.0, 5.0], font_size=9.0)

    add_heading(doc, "十五 资料来源", 1)
    add_body(doc, "以下资料用于核对 Agent、MCP、A2A、评测、安全和长任务相关概念。文档中的行业判断结合你的项目场景进行了取舍，具体实现仍应以当前 SDK 和服务版本为准。")
    add_source(doc, 1, "OpenAI Compaction", "https://developers.openai.com/api/docs/guides/compaction", "长对话和长任务的上下文压缩")
    add_source(doc, 2, "OpenAI Building Reliable Agents with Memory and Compaction", "https://developers.openai.com/cookbook/examples/agents_sdk/building_reliable_agents_memory_compaction", "Memory 与 Compaction 的区分")
    add_source(doc, 3, "OpenAI Evaluate Agent Workflows", "https://developers.openai.com/api/docs/guides/agent-evals", "Trace、Grader、Dataset 和 Eval Run")
    add_source(doc, 4, "OpenAI Tracing", "https://developers.openai.com/api/docs/guides/agents-api/tracing", "Agent、Generation 和 Tool Trace")
    add_source(doc, 5, "LangGraph Thinking in LangGraph", "https://docs.langchain.com/oss/javascript/langgraph/thinking-in-langgraph", "State、Retry、Interrupt 和 Checkpoint")
    add_source(doc, 6, "OpenAI Building Agents", "https://developers.openai.com/tracks/building-agents", "Agent SDK、工具、Handoff、Guardrail 和多 Agent")
    add_source(doc, 7, "OpenAI Guardrails and Human Review", "https://developers.openai.com/api/docs/guides/agents/guardrails-approvals", "工具审批和可恢复的人工中断")
    add_source(doc, 8, "OpenAI Safety in Building Agents", "https://developers.openai.com/api/docs/guides/agent-builder-safety", "Prompt Injection、工具审批和外部不可信内容")
    add_source(doc, 9, "Model Context Protocol Specification", "https://modelcontextprotocol.io/specification/latest", "MCP 角色、Tools、Resources、Prompts 和安全原则")
    add_source(doc, 10, "A2A Protocol", "https://a2a-protocol.org/latest/", "Agent 与 Agent 的发现和通信")
    add_source(doc, 11, "Anthropic Building Effective AI Agents", "https://www.anthropic.com/research/building-effective-agents", "Workflow 与 Agent 的架构区分")
    add_source(doc, 12, "Google Developer Guide to AI Agent Protocols", "https://developers.googleblog.com/developers-guide-to-ai-agent-protocols/", "MCP、A2A 和其他 Agent 协议的分层理解")

    # Simple footer, kept intentionally minimal.
    for section in doc.sections:
        footer = section.footer
        p = footer.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_paragraph_spacing(p, after=0, line=1.0)
        r = p.add_run("Agent 技术进阶学习与项目实践指南")
        set_run_font(r, size=8.5, color=GRAY)

    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    build_document()
