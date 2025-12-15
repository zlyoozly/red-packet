// 格式化金额
export function formatAmount(amount, prefix = '') {
  if (amount === undefined || amount === null) return '-'
  const num = Number(amount)
  if (isNaN(num)) return '-'

  const formatted = num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return prefix + formatted
}

// 格式化日期
export function formatDate(date, format = 'YYYY-MM-DD') {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'

  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
}

// 格式化相对时间
export function formatRelativeTime(date) {
  if (!date) return '-'
  const d = new Date(date)
  const now = new Date()
  const diff = now - d

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`
  } else if (diff < 7 * day) {
    return `${Math.floor(diff / day)}天前`
  } else {
    return formatDate(d, 'MM-DD')
  }
}

// 解析金额输入
export function parseAmount(value) {
  if (typeof value === 'number') return value
  if (!value) return 0
  const num = parseFloat(String(value).replace(/[,，]/g, ''))
  return isNaN(num) ? 0 : num
}

// 获取类型文本
export function getTypeText(type) {
  return type === 'receive' ? '收红包' : '发红包'
}

// 获取类型标签类
export function getTypeClass(type) {
  return type === 'receive' ? 'tag-receive' : 'tag-send'
}
