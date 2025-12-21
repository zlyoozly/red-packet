/**
 * 自然语言文本解析器
 * 将自然语言描述的红包记录解析为结构化数据
 */

// 金额正则：支持 100、100元、100块、￥100、¥100、100.5 等格式
const AMOUNT_PATTERNS = [
  /(\d+(?:\.\d{1,2})?)\s*(?:元|块钱?|块|￥|¥)/g,
  /(?:￥|¥)\s*(\d+(?:\.\d{1,2})?)/g,
  /(?:红包|金额|转账?)\s*[:：]?\s*(\d+(?:\.\d{1,2})?)/g,
  /(\d+(?:\.\d{1,2})?)\s*(?:块钱|块|元钱)/g
]

// 日期正则：支持多种格式
const DATE_PATTERNS = [
  // 2024年1月15日、2024年01月15号
  /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/,
  // 2024-01-15、2024/01/15、2024.01.15
  /(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/,
  // 1月15日、01月15号（默认今年）
  /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/,
  // 1-15、1/15（默认今年）
  /(\d{1,2})[-\/](\d{1,2})(?!\d)/,
  // 昨天、前天、今天、大前天
  /(今天|昨天|前天|大前天)/,
  // 上周、上个月
  /(上周|上个月|这个月|本月)/,
  // 春节、中秋、国庆等节日
  /(春节|除夕|元旦|中秋|国庆|端午|清明|元宵|七夕|重阳|腊八)/
]

// 类型关键词
const TYPE_KEYWORDS = {
  receive: ['收到', '收', '收红包', '收了', '给我', '发给我', '转给我', '收入', '进账', '入账', '收款'],
  send: ['发给', '发', '给', '发红包', '发了', '送给', '转给', '支出', '出账', '转账给', '付款', '随礼', '随了', '包给']
}

// 节日日期映射（返回该年份的具体日期）
const FESTIVAL_DATES = {
  '元旦': (year) => new Date(year, 0, 1),
  '春节': (year) => getChineseNewYear(year),
  '除夕': (year) => {
    const cny = getChineseNewYear(year)
    cny.setDate(cny.getDate() - 1)
    return cny
  },
  '元宵': (year) => {
    const cny = getChineseNewYear(year)
    cny.setDate(cny.getDate() + 14)
    return cny
  },
  '清明': (year) => new Date(year, 3, 4), // 大约4月4日
  '端午': (year) => getChineseFestival(year, 'duanwu'),
  '七夕': (year) => getChineseFestival(year, 'qixi'),
  '中秋': (year) => getChineseFestival(year, 'zhongqiu'),
  '重阳': (year) => getChineseFestival(year, 'chongyang'),
  '国庆': (year) => new Date(year, 9, 1),
  '腊八': (year) => getChineseFestival(year, 'laba')
}

// 简化的农历节日日期（近几年的大致日期）
function getChineseNewYear(year) {
  const cnyDates = {
    2020: new Date(2020, 0, 25),
    2021: new Date(2021, 1, 12),
    2022: new Date(2022, 1, 1),
    2023: new Date(2023, 0, 22),
    2024: new Date(2024, 1, 10),
    2025: new Date(2025, 0, 29),
    2026: new Date(2026, 1, 17),
    2027: new Date(2027, 1, 6)
  }
  return cnyDates[year] || new Date(year, 1, 1) // 默认2月1日
}

function getChineseFestival(year, festival) {
  // 简化处理：返回大致日期
  const festivals = {
    duanwu: { 2024: [6, 10], 2025: [5, 31], 2026: [6, 19] },
    qixi: { 2024: [8, 10], 2025: [8, 29], 2026: [8, 19] },
    zhongqiu: { 2024: [9, 17], 2025: [10, 6], 2026: [9, 25] },
    chongyang: { 2024: [10, 11], 2025: [10, 29], 2026: [10, 18] },
    laba: { 2024: [1, 18], 2025: [1, 7], 2026: [1, 26] }
  }
  const dates = festivals[festival]
  if (dates && dates[year]) {
    return new Date(year, dates[year][0] - 1, dates[year][1])
  }
  return new Date(year, 0, 1)
}

/**
 * 解析日期
 */
function parseDate(text, defaultYear = new Date().getFullYear()) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern)
    if (!match) continue

    // 处理相对日期
    if (match[1] === '今天') return new Date(today)
    if (match[1] === '昨天') {
      const d = new Date(today)
      d.setDate(d.getDate() - 1)
      return d
    }
    if (match[1] === '前天') {
      const d = new Date(today)
      d.setDate(d.getDate() - 2)
      return d
    }
    if (match[1] === '大前天') {
      const d = new Date(today)
      d.setDate(d.getDate() - 3)
      return d
    }
    if (match[1] === '上周') {
      const d = new Date(today)
      d.setDate(d.getDate() - 7)
      return d
    }
    if (match[1] === '上个月') {
      const d = new Date(today)
      d.setMonth(d.getMonth() - 1)
      return d
    }
    if (['这个月', '本月'].includes(match[1])) {
      return new Date(today.getFullYear(), today.getMonth(), 15)
    }

    // 处理节日
    if (FESTIVAL_DATES[match[1]]) {
      // 智能判断年份：如果节日已过，可能是去年的
      const thisYearDate = FESTIVAL_DATES[match[1]](today.getFullYear())
      if (thisYearDate > today) {
        // 节日还没到，可能是说去年的
        return FESTIVAL_DATES[match[1]](today.getFullYear() - 1)
      }
      return thisYearDate
    }

    // 完整日期格式 yyyy年mm月dd日 或 yyyy-mm-dd
    if (match[3]) {
      const year = match[0].includes('年') || match[0].includes('-') || match[0].includes('/')
        ? parseInt(match[1])
        : defaultYear
      const month = match[0].includes('年') ? parseInt(match[2]) : parseInt(match[2])
      const day = parseInt(match[3])
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return new Date(year, month - 1, day)
      }
    }

    // 短日期格式 mm月dd日 或 mm-dd
    if (match[2] && !match[3]) {
      const month = parseInt(match[1])
      const day = parseInt(match[2])
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        let year = defaultYear
        // 如果月份比当前月份大很多，可能是去年
        if (month > today.getMonth() + 4) {
          year = defaultYear - 1
        }
        return new Date(year, month - 1, day)
      }
    }
  }

  return null
}

/**
 * 解析金额
 */
function parseAmount(text) {
  // 先尝试匹配带单位的金额
  for (const pattern of AMOUNT_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      const amount = parseFloat(match[1])
      if (!isNaN(amount) && amount > 0) {
        return amount
      }
    }
  }

  // 尝试匹配纯数字（可能是金额）
  const numbers = text.match(/\d+(?:\.\d{1,2})?/g)
  if (numbers) {
    // 过滤掉可能是日期的数字
    const amounts = numbers.filter(n => {
      const num = parseFloat(n)
      // 排除年份 (2020-2030)
      if (num >= 2020 && num <= 2030) return false
      // 排除可能是月日的小数字组合
      if (num <= 12 && text.includes('月')) return false
      if (num <= 31 && text.includes('日')) return false
      return true
    })

    if (amounts.length > 0) {
      // 选择最可能是金额的数字（通常金额较大或有小数）
      const parsed = amounts.map(a => parseFloat(a)).filter(a => a > 0)
      if (parsed.length > 0) {
        // 优先选择有小数的，或者较大的数
        const withDecimal = parsed.find(a => a % 1 !== 0)
        return withDecimal || Math.max(...parsed)
      }
    }
  }

  return null
}

/**
 * 解析类型（收/发）
 */
function parseType(text) {
  // 检查是否包含发红包关键词
  for (const keyword of TYPE_KEYWORDS.send) {
    if (text.includes(keyword)) {
      return 'send'
    }
  }

  // 检查是否包含收红包关键词
  for (const keyword of TYPE_KEYWORDS.receive) {
    if (text.includes(keyword)) {
      return 'receive'
    }
  }

  // 根据语序判断
  // "张三给我" 或 "从张三那" -> 收
  if (/给我|转给我|发给我/.test(text)) {
    return 'receive'
  }
  // "给张三" 或 "发给张三" -> 发
  if (/给.{1,4}(?:元|块|$)|发给.{1,4}/.test(text)) {
    return 'send'
  }

  return null
}

/**
 * 解析人名
 */
function parsePerson(text, type) {
  // 移除日期和金额相关的文字，便于提取人名
  let cleanText = text
    .replace(/\d{4}[-\/年]\d{1,2}[-\/月]\d{1,2}[日号]?/g, '')
    .replace(/\d{1,2}[-\/月]\d{1,2}[日号]?/g, '')
    .replace(/\d+(?:\.\d{1,2})?\s*(?:元|块钱?|￥|¥)/g, '')
    .replace(/(?:￥|¥)\s*\d+(?:\.\d{1,2})?/g, '')
    .replace(/今天|昨天|前天|大前天|上周|上个月|这个月|本月/g, '')
    .replace(/春节|除夕|元旦|中秋|国庆|端午|清明|元宵|七夕|重阳|腊八/g, '')

  // 常见的人名提取模式
  const personPatterns = [
    // "收到张三的红包"、"张三发的红包"
    /收到(.{1,8}?)(?:的|发的|给的|转的)/,
    /(.{1,8}?)(?:发的|给的|转的|送的)红包/,
    // "给张三发红包"、"发给张三"
    /(?:给|发给|转给|送给)(.{1,8})(?:发|红包|元|块|$)/,
    /(?:发|转|给)(.{1,8}?)(?:\d|元|块|红包)/,
    // "张三给我"
    /(.{1,8}?)(?:给我|转给我|发给我)/,
    // "从张三那收到"
    /从(.{1,8}?)(?:那|处|这)/,
    // "随礼给张三"、"包给张三"
    /(?:随礼|随了|包)(?:给)?(.{1,8}?)(?:\d|元|块|$)/,
    // "张三 200元" 或 "张三收到200"（人名在开头）
    /^(.{2,4})(?:\s+|，|,)(?:收到?|发|给)?/,
    // "200元 张三" 或 "收到张三200"（人名在中间或后面）
    /(?:收到?|发给?)(.{2,4})(?:\d|元|块)/
  ]

  for (const pattern of personPatterns) {
    const match = cleanText.match(pattern)
    if (match && match[1]) {
      const person = match[1].trim()
        .replace(/^[的给从向]/, '')
        .replace(/[的]$/, '')
        .trim()

      // 过滤无效人名
      if (person.length >= 1 && person.length <= 8) {
        // 排除常见的非人名词汇
        const invalidNames = ['红包', '元', '块', '钱', '我', '他', '她', '收到', '发出', '发给', '给']
        if (!invalidNames.includes(person)) {
          return person
        }
      }
    }
  }

  return null
}

/**
 * 解析备注/情况说明
 */
function parseRemark(text, parsedData) {
  // 移除已解析的信息
  let remark = text

  // 保留可能的备注关键词
  const remarkPatterns = [
    /(?:备注|说明|情况|原因|事由)[:：]?\s*(.+)/,
    /(?:春节|除夕|元旦|中秋|国庆|端午|清明|元宵|七夕|重阳|腊八)红?包?/,
    /(?:生日|结婚|满月|周岁|乔迁|升学|开业)红?包?/,
    /(?:随礼|份子钱|礼金|压岁钱|红包)/
  ]

  for (const pattern of remarkPatterns) {
    const match = text.match(pattern)
    if (match) {
      return match[1] || match[0]
    }
  }

  return ''
}

/**
 * 解析单行文本
 */
export function parseLine(text) {
  if (!text || typeof text !== 'string') {
    return null
  }

  text = text.trim()
  if (!text) {
    return null
  }

  const type = parseType(text)
  const amount = parseAmount(text)
  const date = parseDate(text)
  const person = parsePerson(text, type)
  const remark = parseRemark(text, { type, amount, date, person })

  // 至少需要有金额和人名或类型
  if (!amount) {
    return {
      success: false,
      error: '无法识别金额',
      original: text
    }
  }

  if (!person && !type) {
    return {
      success: false,
      error: '无法识别往来对象和红包类型',
      original: text
    }
  }

  return {
    success: true,
    data: {
      type: type || 'receive', // 默认为收
      person: person || '未知',
      amount: amount,
      date: date || new Date(),
      remark: remark
    },
    original: text
  }
}

/**
 * 检测是否为简单格式行（人名：金额 或 人名 金额）
 */
function isSimpleFormatLine(line) {
  // 匹配 "公公：880" 或 "公公:880" 或 "公公 880" 格式
  return /^[\u4e00-\u9fa5a-zA-Z]{1,8}[\s:：]\s*\d+(?:\.\d{1,2})?$/.test(line.trim())
}

/**
 * 解析简单格式行
 */
function parseSimpleLine(line, context = {}) {
  const match = line.trim().match(/^([\u4e00-\u9fa5a-zA-Z]+)[\s:：]\s*(\d+(?:\.\d{1,2})?)$/)
  if (!match) return null

  const person = match[1].trim()
  const amount = parseFloat(match[2])

  if (!person || isNaN(amount) || amount <= 0) return null

  return {
    success: true,
    data: {
      type: context.type || 'receive',
      person: person,
      amount: amount,
      date: context.date || new Date(),
      remark: context.remark || ''
    },
    original: line
  }
}

/**
 * 解析标题行，提取上下文信息
 */
function parseContextLine(line) {
  const context = {
    type: 'receive', // 默认收红包
    date: new Date(),
    remark: ''
  }

  // 检测类型
  if (/发|给|送|支出|随礼/.test(line)) {
    context.type = 'send'
  } else if (/收|进|入/.test(line)) {
    context.type = 'receive'
  }

  // 尝试提取日期
  const dateResult = parseDate(line)
  if (dateResult) {
    context.date = dateResult
  }

  // 提取备注（整行作为备注）
  context.remark = line.trim()

  return context
}

/**
 * 解析多行文本
 */
export function parseText(text) {
  if (!text || typeof text !== 'string') {
    return { success: [], failed: [] }
  }

  // 按行分割，支持多种换行符
  const lines = text
    .split(/[\n\r]+/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#') && !line.startsWith('//'))

  const success = []
  const failed = []

  // 检测是否为批量格式（标题行 + 多条简单格式记录）
  // 判断条件：第一行不是简单格式，后面有多行简单格式
  let context = null
  let isBatchMode = false

  if (lines.length >= 2) {
    const firstLineIsSimple = isSimpleFormatLine(lines[0])
    const hasMultipleSimpleLines = lines.slice(1).filter(isSimpleFormatLine).length >= 1

    if (!firstLineIsSimple && hasMultipleSimpleLines) {
      isBatchMode = true
      context = parseContextLine(lines[0])
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // 批量模式下，跳过第一行（标题行）
    if (isBatchMode && i === 0) {
      continue
    }

    // 尝试简单格式解析
    if (isSimpleFormatLine(line)) {
      const result = parseSimpleLine(line, context || {})
      if (result && result.success) {
        success.push(result)
        continue
      }
    }

    // 检查是否是新的上下文行（非简单格式，且后面跟着简单格式）
    if (!isSimpleFormatLine(line) && i < lines.length - 1) {
      const nextLinesAreSimple = lines.slice(i + 1).some(isSimpleFormatLine)
      if (nextLinesAreSimple) {
        context = parseContextLine(line)
        continue
      }
    }

    // 常规解析
    const result = parseLine(line)
    if (!result) continue

    if (result.success) {
      success.push(result)
    } else {
      failed.push(result)
    }
  }

  return { success, failed }
}

/**
 * 格式化解析结果为可导入的记录格式
 */
export function formatForImport(parseResults) {
  return parseResults.success.map(result => ({
    type: result.data.type,
    person: result.data.person,
    amount: result.data.amount,
    date: result.data.date,
    remark: result.data.remark || ''
  }))
}

export default {
  parseLine,
  parseText,
  formatForImport
}
