export type ActiveModule = 'horizons' | 'calendar' | 'progress' | 'workspace' | 'insights'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years' | 'calendar'

// 排序相关类型 - 统一导入自goalSorting
export type { SortType, SortDirection } from '../utils/goalSorting'

// 时间容器相关类型 - 支持统一时间容器架构
export type TimeType = 'day' | 'week'

export interface BaseGoal {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  updatedAt: Date
  backgroundColor?: string  // 目标背景颜色
  workspaceId: string        // 工作空间ID
  // 递增时间字段设计
  plannedYear: number         // 必选：所有目标都有年份
  plannedMonth?: number       // 可选：月级及以下精度目标才有 (1-12)
  plannedWeek?: number        // 可选：周级目标才有（年内第几周）
  plannedDay?: Date          // 可选：日级目标才有（完整日期）
  // 层级管理字段
  parentId?: string        // 父目标ID
  childrenIds: string[]    // 子目标ID数组
  level: number           // 层级深度 (0=根目标, 1=一级子目标...)
  // 排序字段
  customOrder?: number    // 用户拖拽排序后的自定义序号
  // 收藏字段
  isPinned?: boolean      // 目标是否被收藏
}

export interface Goal extends BaseGoal {
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
}

export interface DayGoal extends BaseGoal {
  horizon: 'days'
}

export interface WeekGoal extends BaseGoal {
  horizon: 'weeks'
}

export interface MonthGoal extends BaseGoal {
  horizon: 'months'
}

export interface YearGoal extends BaseGoal {
  horizon: 'years'
}

export interface PinnedItem {
  id: string
  type: 'goal'
  itemId: string
  title: string
  description?: string
  createdAt: Date
  pinnedAt: Date
}

export interface FavoriteItem {
  id: string
  type: 'goal'
  itemId: string
  title: string
  description?: string
  createdAt: Date
  favoritedAt: Date
}

export interface Board {
  id: string
  title: string
  description?: string
  color?: string
  items: string[]
  createdAt: Date
  updatedAt: Date
}

export interface ActivityLog {
  id: string
  type: 'goal_created' | 'goal_completed' | 'goal_deleted' | 'goal_updated'
  entityType: 'goal' | 'subgoal'
  entityId: string
  title: string
  description?: string
  timestamp: Date
  workspaceId: string  // 添加工作空间ID字段
  metadata?: {
    parentGoalId?: string
    timeSpent?: number
  }
}

export interface Workspace {
  id: string
  name: string
  description?: string
  color?: string
  createdAt: Date
  updatedAt: Date
}

export interface WorkspaceStats {
  id: string
  totalGoals: number
  completedGoals: number
  activeGoals: number
  lastActivity: Date
}