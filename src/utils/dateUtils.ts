import { DateDisplayMode } from '../contexts/SettingsContext'

// 中文月份名称
const chineseMonths = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月'
]

// 英文月份名称
const englishMonths = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// 中文星期名称
const chineseDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

// 英文星期名称
const englishDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/**
 * 格式化月份名称
 */
export const formatMonth = (date: Date, mode: DateDisplayMode): string => {
  const monthIndex = date.getMonth()
  return mode === 'chinese' ? chineseMonths[monthIndex] : englishMonths[monthIndex]
}

/**
 * 格式化星期名称
 */
export const formatDay = (date: Date, mode: DateDisplayMode): string => {
  const dayIndex = date.getDay()
  return mode === 'chinese' ? chineseDays[dayIndex] : englishDays[dayIndex]
}

/**
 * 格式化年份
 */
export const formatYear = (date: Date, mode: DateDisplayMode): string => {
  const year = date.getFullYear()
  return mode === 'chinese' ? `${year}年` : year.toString()
}

/**
 * 格式化日期
 */
export const formatDate = (date: Date, mode: DateDisplayMode): string => {
  const day = date.getDate()
  return mode === 'chinese' ? `${day}日` : day.toString()
}

/**
 * 格式化完整日期
 */
export const formatFullDate = (date: Date, mode: DateDisplayMode): string => {
  const year = formatYear(date, mode)
  const month = formatMonth(date, mode)
  const day = formatDate(date, mode)
  
  if (mode === 'chinese') {
    return `${year}${month}${day}`
  } else {
    return `${month} ${day}, ${year.replace('年', '')}`
  }
}

/**
 * 格式化月份和年份
 */
export const formatMonthYear = (date: Date, mode: DateDisplayMode): string => {
  const year = formatYear(date, mode)
  const month = formatMonth(date, mode)
  
  if (mode === 'chinese') {
    return `${year}${month}`
  } else {
    return `${month} ${year.replace('年', '')}`
  }
}
