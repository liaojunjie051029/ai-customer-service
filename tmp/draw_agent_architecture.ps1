Add-Type -AssemblyName System.Drawing

$width = 2400
$height = 1580
$output = 'C:\text\ai-customer-service\客服Agent架构流程图.png'

$bitmap = [System.Drawing.Bitmap]::new($width, $height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$graphics.Clear([System.Drawing.Color]::FromArgb(247, 249, 252))

function New-Font([float]$size, [System.Drawing.FontStyle]$style = [System.Drawing.FontStyle]::Regular) {
  try {
    return [System.Drawing.Font]::new('Microsoft YaHei UI', $size, $style)
  } catch {
    return [System.Drawing.Font]::new('Microsoft YaHei', $size, $style)
  }
}

$titleFont = New-Font 32 ([System.Drawing.FontStyle]::Bold)
$subtitleFont = New-Font 17 ([System.Drawing.FontStyle]::Regular)
$headerFont = New-Font 22 ([System.Drawing.FontStyle]::Bold)
$bodyFont = New-Font 17 ([System.Drawing.FontStyle]::Regular)
$smallFont = New-Font 15 ([System.Drawing.FontStyle]::Regular)
$tinyFont = New-Font 13 ([System.Drawing.FontStyle]::Regular)

$textColor = [System.Drawing.Color]::FromArgb(27, 39, 61)
$mutedColor = [System.Drawing.Color]::FromArgb(83, 99, 122)
$lineColor = [System.Drawing.Color]::FromArgb(100, 116, 139)
$white = [System.Drawing.Color]::FromArgb(255, 255, 255)
$blueFill = [System.Drawing.Color]::FromArgb(226, 238, 255)
$blueBorder = [System.Drawing.Color]::FromArgb(63, 113, 190)
$greenFill = [System.Drawing.Color]::FromArgb(226, 246, 235)
$greenBorder = [System.Drawing.Color]::FromArgb(53, 145, 91)
$orangeFill = [System.Drawing.Color]::FromArgb(255, 239, 218)
$orangeBorder = [System.Drawing.Color]::FromArgb(205, 121, 35)
$purpleFill = [System.Drawing.Color]::FromArgb(239, 231, 255)
$purpleBorder = [System.Drawing.Color]::FromArgb(115, 82, 172)
$grayFill = [System.Drawing.Color]::FromArgb(235, 239, 245)
$grayBorder = [System.Drawing.Color]::FromArgb(106, 122, 145)

function New-RoundPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r = 18) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-Box([float]$x, [float]$y, [float]$w, [float]$h, [string]$title, [string]$body, [System.Drawing.Color]$fill, [System.Drawing.Color]$border, [bool]$emphasis = $false) {
  $path = New-RoundPath $x $y $w $h 18
  $brush = [System.Drawing.SolidBrush]::new($fill)
  $pen = [System.Drawing.Pen]::new($border, $(if ($emphasis) { 4 } else { 2 }))
  $graphics.FillPath($brush, $path)
  $graphics.DrawPath($pen, $path)
  $brush.Dispose(); $pen.Dispose(); $path.Dispose()

  $titleRect = [System.Drawing.RectangleF]::new($x + 18, $y + 13, $w - 36, 34)
  $titleFormat = New-Object System.Drawing.StringFormat
  $titleFormat.Alignment = [System.Drawing.StringAlignment]::Center
  $titleFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
  $titleBrush = [System.Drawing.SolidBrush]::new($textColor)
  $graphics.DrawString($title, $headerFont, $titleBrush, $titleRect, $titleFormat)
  $titleBrush.Dispose(); $titleFormat.Dispose()

  $bodyRect = [System.Drawing.RectangleF]::new($x + 22, $y + 55, $w - 44, $h - 68)
  $bodyFormat = New-Object System.Drawing.StringFormat
  $bodyFormat.Alignment = [System.Drawing.StringAlignment]::Center
  $bodyFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
  $bodyFormat.Trimming = [System.Drawing.StringTrimming]::Word
  $bodyBrush = [System.Drawing.SolidBrush]::new($mutedColor)
  $graphics.DrawString($body, $bodyFont, $bodyBrush, $bodyRect, $bodyFormat)
  $bodyBrush.Dispose(); $bodyFormat.Dispose()
}

function Draw-Pill([float]$x, [float]$y, [float]$w, [float]$h, [string]$text, [System.Drawing.Color]$fill, [System.Drawing.Color]$border) {
  $path = New-RoundPath $x $y $w $h ($h / 2)
  $brush = [System.Drawing.SolidBrush]::new($fill)
  $pen = [System.Drawing.Pen]::new($border, 1.5)
  $graphics.FillPath($brush, $path)
  $graphics.DrawPath($pen, $path)
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $textBrush = [System.Drawing.SolidBrush]::new($textColor)
  $graphics.DrawString($text, $smallFont, $textBrush, ([System.Drawing.RectangleF]::new($x, $y, $w, $h)), $format)
  $textBrush.Dispose(); $format.Dispose(); $brush.Dispose(); $pen.Dispose(); $path.Dispose()
}

function Draw-Arrow([float]$x1, [float]$y1, [float]$x2, [float]$y2, [string]$label = '') {
  $pen = [System.Drawing.Pen]::new($lineColor, 3)
  $cap = [System.Drawing.Drawing2D.AdjustableArrowCap]::new(7, 7, $true)
  $pen.CustomEndCap = $cap
  $graphics.DrawLine($pen, $x1, $y1, $x2, $y2)
  $pen.Dispose(); $cap.Dispose()
  if ($label -ne '') {
    $mx = ($x1 + $x2) / 2
    $my = ($y1 + $y2) / 2
    $labelBrush = [System.Drawing.SolidBrush]::new($mutedColor)
    $labelFormat = New-Object System.Drawing.StringFormat
    $labelFormat.Alignment = [System.Drawing.StringAlignment]::Center
    $labelFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
    $graphics.DrawString($label, $tinyFont, $labelBrush, ([System.Drawing.RectangleF]::new($mx - 100, $my - 14, 200, 28)), $labelFormat)
    $labelBrush.Dispose(); $labelFormat.Dispose()
  }
}

# Header
$graphics.DrawString('制造业智能客服 Agent 平台架构流程图（V0）', $titleFont, ([System.Drawing.SolidBrush]::new($textColor)), ([System.Drawing.PointF]::new(70, 34)))
$graphics.DrawString('核心原则：对话 Agent 负责理解与协调；业务工作流、知识中台和控制中台负责约束与执行。', $subtitleFont, ([System.Drawing.SolidBrush]::new($mutedColor)), ([System.Drawing.PointF]::new(74, 84)))

# Main nodes
Draw-Box 70 170 330 150 '客户渠道' "Web / 移动端 / 客户聊天入口`n文本、图片、附件、会话" $white $grayBorder
Draw-Box 510 170 360 150 '对话接入层' "认证与会话`n流式输出 / 请求限流`n创建 Conversation Run" $grayFill $grayBorder
Draw-Box 960 125 850 470 '对话 Agent Runtime' "意图路由 · 上下文构建 · 工作流编排 · 工具调用 · 回答校验" $blueFill $blueBorder $true
Draw-Box 1900 170 410 360 '工具 / MCP 网关' "工具白名单`n参数校验 · 权限`n超时 · 重试 · 审计`n本地工具 / MCP / 外部搜索" $purpleFill $purpleBorder

# Runtime inner pills
Draw-Pill 1010 245 230 54 '意图与风险识别' ([System.Drawing.Color]::FromArgb(244, 248, 255)) $blueBorder
Draw-Pill 1280 245 230 54 '上下文构建' ([System.Drawing.Color]::FromArgb(244, 248, 255)) $blueBorder
Draw-Pill 1550 245 210 54 '回答校验' ([System.Drawing.Color]::FromArgb(244, 248, 255)) $blueBorder

Draw-Box 1010 345 235 160 '产品问答' "产品参数、功能、`n使用方法、适用场景" $white $blueBorder
Draw-Box 1275 345 235 160 '资料推荐' "图片、视频、说明书`n按产品和类型查询" $white $blueBorder
Draw-Box 1540 345 235 220 '故障排查' "收集型号与症状`n查询故障流程`n给出安全步骤`n等待反馈 / 转人工" $white $blueBorder

# Knowledge center
Draw-Box 420 700 1460 365 '知识与检索中台（数据中控）' '' $greenFill $greenBorder $true
$knowledgeNoteFormat = New-Object System.Drawing.StringFormat
$knowledgeNoteFormat.Alignment = [System.Drawing.StringAlignment]::Center
$knowledgeNoteFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
$knowledgeNoteBrush = [System.Drawing.SolidBrush]::new($mutedColor)
$graphics.DrawString('原始数据接入 · 标准化 · 审核发布 · 版本管理 · 结构化查询 · 混合检索 · 重排序 · 来源引用', $smallFont, $knowledgeNoteBrush, ([System.Drawing.RectangleF]::new(455, 755, 1390, 35)), $knowledgeNoteFormat)
$knowledgeNoteBrush.Dispose(); $knowledgeNoteFormat.Dispose()
Draw-Pill 475 820 255 54 '产品结构化数据' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 760 820 255 54 '文档与故障知识' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 1045 820 255 54 '图片 / 视频 / 文档资源' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 1330 820 255 54 '向量 + 关键词索引' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 1615 820 205 54 '检索与引用 API' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 650 930 290 54 '原始数据 / 文档版本' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 1020 930 290 54 '质量校验 / 人工审核' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder
Draw-Pill 1390 930 290 54 '发布 / 下线 / 重建索引' ([System.Drawing.Color]::FromArgb(241, 252, 244)) $greenBorder

# Selection workflow
Draw-Box 70 1160 700 270 '产品选型与需求书工作流' "独立表单入口`n字段校验 · 产品规则匹配`n结构化需求 · 标准需求书" $orangeFill $orangeBorder $true
Draw-Pill 115 1370 190 50 '表单配置' ([System.Drawing.Color]::FromArgb(255, 248, 237)) $orangeBorder
Draw-Pill 330 1370 190 50 '规则版本' ([System.Drawing.Color]::FromArgb(255, 248, 237)) $orangeBorder
Draw-Pill 545 1370 175 50 '文档生成' ([System.Drawing.Color]::FromArgb(255, 248, 237)) $orangeBorder

# AI control center
Draw-Box 850 1160 1480 270 'AI 质量 / 可观测性 / 成本中控' "Trace：模型、工具、检索、工作流`n评测：路由、引用、答案、故障安全性`n成本：Token、模型、延迟、预算、限额" $purpleFill $purpleBorder $true
Draw-Pill 900 1370 250 50 'Trace 与审计' ([System.Drawing.Color]::FromArgb(247, 241, 255)) $purpleBorder
Draw-Pill 1180 1370 250 50 '离线 / 在线评测' ([System.Drawing.Color]::FromArgb(247, 241, 255)) $purpleBorder
Draw-Pill 1460 1370 250 50 'Token / 成本预算' ([System.Drawing.Color]::FromArgb(247, 241, 255)) $purpleBorder
Draw-Pill 1740 1370 250 50 '反馈与样本回放' ([System.Drawing.Color]::FromArgb(247, 241, 255)) $purpleBorder
Draw-Pill 2020 1370 250 50 '模型 / Prompt 版本' ([System.Drawing.Color]::FromArgb(247, 241, 255)) $purpleBorder

# Shared foundation footer
Draw-Box 70 1460 2260 82 '公共基础能力' "PostgreSQL：产品、文档、规则、Run/Step、Trace　|　Redis：会话缓存　|　对象存储：原始文件和媒体　|　模型网关：模型、限额、降级　|　权限与租户" $grayFill $grayBorder

# Arrows
Draw-Arrow 400 245 510 245 '消息'
Draw-Arrow 870 245 960 245 '请求'
Draw-Arrow 1810 285 1900 285 '工具调用'
Draw-Arrow 1900 430 1810 475 '工具结果'
Draw-Arrow 1100 595 1050 700 '检索 / 产品数据'
Draw-Arrow 1390 595 1450 700 '媒体 / 故障资料'
Draw-Arrow 1775 470 1900 700 '调用知识 API'
Draw-Arrow 770 1280 850 1280 '工作流事件'
Draw-Arrow 1385 595 1385 1160 '运行事件'
Draw-Arrow 1680 595 1690 1160 '工具 / 检索 Trace'
Draw-Arrow 1150 1065 1150 1160 '检索质量'
Draw-Arrow 1500 1065 1500 1160 '索引 / 版本事件'
Draw-Arrow 420 1280 350 1065 '产品规则 / 文档'
Draw-Arrow 1200 1430 1200 1460 '持久化'
Draw-Arrow 1750 1430 1750 1460 '配置与审计'

# Legend
$legendY = 1085
$graphics.DrawString('模块关系：', $smallFont, ([System.Drawing.SolidBrush]::new($mutedColor)), ([System.Drawing.PointF]::new(420, $legendY)))
Draw-Pill 515 $legendY 145 34 '主流程' $blueFill $blueBorder
Draw-Pill 680 $legendY 145 34 '数据中台' $greenFill $greenBorder
Draw-Pill 845 $legendY 145 34 '业务工作流' $orangeFill $orangeBorder
Draw-Pill 1010 $legendY 175 34 '控制与评测' $purpleFill $purpleBorder

$bitmap.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bitmap.Dispose()
Write-Output $output
