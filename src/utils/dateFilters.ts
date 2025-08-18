export type DateFilterType = 'today' | 'yesterday' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'custom'

export interface DateFilter {
  type: DateFilterType
  startDate?: Date
  endDate?: Date
  label: string
  icon?: string
}

export interface DateRange {
  start: Date
  end: Date
}

// 日期范围计算工具函数
export const getDateRange = (filterType: DateFilterType, customStart?: Date, customEnd?: Date): DateRange => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  
  switch (filterType) {
    case 'today':
      return {
        start: today,
        end: new Date(today.getTime() + 24 * 60 * 60 * 1000)
      }
    
    case 'yesterday':
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
      return {
        start: yesterday,
        end: today
      }
    
    case 'thisWeek':
      const startOfWeek = new Date(today)
      const dayOfWeek = startOfWeek.getDay()
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
      startOfWeek.setDate(startOfWeek.getDate() + mondayOffset)
      startOfWeek.setHours(0, 0, 0, 0)
      
      const endOfWeek = new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000)
      return {
        start: startOfWeek,
        end: endOfWeek
      }
    
    case 'lastWeek':
      const lastWeekStart = new Date(today)
      const lastWeekDay = lastWeekStart.getDay()
      const lastWeekMondayOffset = lastWeekDay === 0 ? -6 : 1 - lastWeekDay
      lastWeekStart.setDate(lastWeekStart.getDate() + lastWeekMondayOffset - 7)
      lastWeekStart.setHours(0, 0, 0, 0)
      
      const lastWeekEnd = new Date(lastWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000)
      return {
        start: lastWeekStart,
        end: lastWeekEnd
      }
    
    case 'thisMonth':
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1)
      return {
        start: startOfMonth,
        end: endOfMonth
      }
    
    case 'lastMonth':
      const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      return {
        start: startOfLastMonth,
        end: endOfLastMonth
      }
    
    case 'custom':
      if (customStart && customEnd) {
        return {
          start: customStart,
          end: customEnd
        }
      }
      // 默认显示最近7天
      const defaultStart = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
      return {
        start: defaultStart,
        end: new Date(today.getTime() + 24 * 60 * 60 * 1000)
      }
    
    default:
      return {
        start: today,
        end: new Date(today.getTime() + 24 * 60 * 60 * 1000)
      }
  }
}

// 格式化日期显示
export const formatDateLabel = (filter: DateFilter): string => {
  const { type, startDate, endDate } = filter
  
  switch (type) {
    case 'today':
      return '今天'
    case 'yesterday':
      return '昨天'
    case 'thisWeek':
      return '本周'
    case 'lastWeek':
      return '上周'
    case 'thisMonth':
      return '本月'
    case 'lastMonth':
      return '上月'
    case 'custom':
      if (startDate && endDate) {
        const format = (date: Date) => date.toLocaleDateString('zh-CN', {
          month: 'short',
          day: 'numeric'
        })
        return `${format(startDate)} - ${format(endDate)}`
      }
      return '自定义'
    default:
      return '全部'
  }
}

// 获取所有可用的日期筛选选项
export const getDateFilterOptions = (): DateFilter[] => {
  const options: DateFilter[] = [
    { type: 'today', label: '今天', icon: '📅' },
    { type: 'yesterday', label: '昨天', icon: '📅' },
    { type: 'thisWeek', label: '本周', icon: '📅' },
    { type: 'lastWeek', label: '上周', icon: '📅' },
    { type: 'thisMonth', label: '本月', icon: '📅' },
    { type: 'lastMonth', label: '上月', icon: '📅' },
    { type: 'custom', label: '自定义', icon: '⚙️' }
  ]
  
  return options
}

// 检查日期是否在范围内
export const isDateInRange = (date: Date, range: DateRange): boolean => {
  return date >= range.start && date < range.end
}

// 获取相对时间描述
export const getRelativeTimeDescription = (date: Date): string => {
  const now = new Date()
  const diffInMs = now.getTime() - date.getTime()
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
  
  if (diffInMinutes < 1) {
    return '刚刚'
  } else if (diffInMinutes < 60) {
    return `${diffInMinutes}分钟前`
  } else if (diffInHours < 24) {
    return `${diffInHours}小时前`
  } else if (diffInDays < 7) {
    return `${diffInDays}天前`
  } else {
    return date.toLocaleDateString('zh-CN')
  }
}