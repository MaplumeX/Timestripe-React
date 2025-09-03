// 时间导航相关常量
export const TIME_NAVIGATION = {
  MIN_YEAR: 2020,
  MAX_YEAR: 2050,
  MIN_DATE: new Date(2020, 0, 1),
  MAX_DATE: new Date(2050, 11, 31)
} as const

// 拖拽动画常量  
export const DRAG_ANIMATION = {
  DURATION: 150,
  CUSTOM_ORDER_STEP: 100
} as const

// 容器ID前缀
export const CONTAINER_PREFIXES = {
  DAY: 'day',
  WEEK: 'week', 
  MONTH: 'month',
  YEAR: 'year'
} as const

// 视图类型映射
export const VIEW_TO_TIME_CONTEXT = {
  days: 'day',
  weeks: 'week',
  months: 'month', 
  years: 'year',
  dashboard: 'dashboard'
} as const

// 上下文列映射
export const VIEW_TO_CONTEXT = {
  days: { type: 'week', key: 'weekContext' },
  weeks: { type: 'month', key: 'monthContext' },
  months: { type: 'year', key: 'yearContext' }
} as const

// 默认排序配置
export const DEFAULT_SORT_CONFIG = {
  type: 'createdAt',
  direction: 'desc'
} as const