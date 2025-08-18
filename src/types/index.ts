export type ActiveModule = 'horizons' | 'calendar' | 'progress'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'

export interface BaseTask {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  updatedAt: Date
  dueDate?: Date
  priority: 'low' | 'medium' | 'high'
  tags: string[]
  timeBlock?: {
    startTime: Date
    endTime: Date
  }
  // 层级管理字段
  parentId?: string        // 父任务ID
  childrenIds: string[]    // 子任务ID数组
  level: number           // 层级深度 (0=根任务, 1=一级子任务...)
  sortOrder: number       // 同级任务的排序序号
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

export interface TimeBlock {
  id: string
  taskId: string
  startTime: Date
  endTime: Date
  title: string
  description?: string
  color?: string
}

export interface DailyGoal {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  targetDate: Date
}

export interface WeeklyGoal {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  targetDate: Date
  tasks: string[]
}

export interface MonthlyGoal {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  targetDate: Date
  weeklyGoals: string[]
}

export interface YearlyGoal {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  targetDate: Date
  monthlyGoals: string[]
}

export interface LifeGoal {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  targetDate?: Date
  yearlyGoals: string[]
}

export interface PinnedItem {
  id: string
  type: 'task' | 'goal' | 'timeblock'
  itemId: string
  title: string
  description?: string
  createdAt: Date
  pinnedAt: Date
}

export interface FavoriteItem {
  id: string
  type: 'task' | 'goal' | 'timeblock'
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
  metadata?: {
    parentTaskId?: string
    priority?: 'low' | 'medium' | 'high'
    timeSpent?: number
  }
}