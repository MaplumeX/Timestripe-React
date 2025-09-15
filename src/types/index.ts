export type ActiveModule = 'horizons' | 'calendar' | 'progress' | 'workspace' | 'insights'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years' | 'calendar'

// 排序相关类型 - 统一导入自taskSorting
export type { SortType, SortDirection } from '../utils/taskSorting'

// 时间容器相关类型 - 支持统一时间容器架构
export type TimeType = 'day' | 'week'

export interface BaseTask {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  updatedAt: Date
  backgroundColor?: string  // 任务背景颜色
  workspaceId: string        // 工作空间ID
  // 递增时间字段设计
  plannedYear: number         // 必选：所有任务都有年份
  plannedMonth?: number       // 可选：月级及以下精度任务才有 (1-12)
  plannedWeek?: number        // 可选：周级任务才有（年内第几周）
  plannedDay?: Date          // 可选：日级任务才有（完整日期）
  // 层级管理字段
  parentId?: string        // 父任务ID
  childrenIds: string[]    // 子任务ID数组
  level: number           // 层级深度 (0=根任务, 1=一级子任务...)
  // 排序字段
  customOrder?: number    // 用户拖拽排序后的自定义序号
  // 收藏字段
  isPinned?: boolean      // 任务是否被收藏
}

export interface Task extends BaseTask {
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
}

export interface DayTask extends BaseTask {
  horizon: 'days'
}

export interface WeekTask extends BaseTask {
  horizon: 'weeks'
}

export interface MonthTask extends BaseTask {
  horizon: 'months'
}

export interface YearTask extends BaseTask {
  horizon: 'years'
}

export interface PinnedItem {
  id: string
  type: 'task'
  itemId: string
  title: string
  description?: string
  createdAt: Date
  pinnedAt: Date
}

export interface FavoriteItem {
  id: string
  type: 'task'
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
  type: 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'
  entityType: 'task' | 'subtask'
  entityId: string
  title: string
  description?: string
  timestamp: Date
  workspaceId: string  // 添加工作空间ID字段
  metadata?: {
    parentTaskId?: string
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
  isDefault?: boolean  // 标记是否为默认工作空间
}

export interface WorkspaceStats {
  id: string
  totalTasks: number
  completedTasks: number
  activeTasks: number
  lastActivity: Date
}