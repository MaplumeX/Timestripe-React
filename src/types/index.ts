export type ActiveModule = 'horizons' | 'calendar' | 'progress'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'

export interface Task {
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