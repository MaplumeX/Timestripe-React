import React, { createContext, useContext, useEffect, useState } from 'react'
import { Task, DayTask, WeekTask, MonthTask, YearTask, PinnedItem, FavoriteItem, Board, ActivityLog } from '../types'
import { dataService } from '../services/DataService'
import { createTaskTimeFields } from '../utils/taskTimeUtils'
import { migrateAllTasks, needsMigration } from '../utils/dataMigration'

interface DataContextType {
  tasks: Task[]
  dayTasks: DayTask[]
  weekTasks: WeekTask[]
  monthTasks: MonthTask[]
  yearTasks: YearTask[]
  pinnedItems: PinnedItem[]
  favoriteItems: FavoriteItem[]
  boards: Board[]
  loading: boolean
  error: string | null
  refreshData: () => Promise<void>
  createTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }) => Promise<Task>
  createDayTask: (task: Omit<DayTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }) => Promise<DayTask>
  createWeekTask: (task: Omit<WeekTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }) => Promise<WeekTask>
  createMonthTask: (task: Omit<MonthTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }) => Promise<MonthTask>
  createYearTask: (task: Omit<YearTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }) => Promise<YearTask>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  getTaskById: (id: string) => Promise<Task | null>
  // 层级管理方法
  createSubTask: (parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }) => Promise<Task>
  getChildTasks: (parentId: string) => Promise<Task[]>
  getRootTasks: () => Promise<Task[]>
  moveTaskToParent: (taskId: string, newParentId?: string) => Promise<void>
  pinItem: (item: Omit<PinnedItem, 'id' | 'createdAt' | 'pinnedAt'>) => Promise<void>
  unpinItem: (id: string) => Promise<void>
  favoriteItem: (item: Omit<FavoriteItem, 'id' | 'createdAt' | 'favoritedAt'>) => Promise<void>
  unfavoriteItem: (id: string) => Promise<void>
  createBoard: (board: Omit<Board, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>
  updateBoard: (id: string, updates: Partial<Board>) => Promise<void>
  deleteBoard: (id: string) => Promise<void>
  // Activity Log methods
  getActivityLogs: (limit?: number, offset?: number) => Promise<ActivityLog[]>
}

const DataContext = createContext<DataContextType | undefined>(undefined)

export const useData = () => {
  const context = useContext(DataContext)
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}

interface DataProviderProps {
  children: React.ReactNode
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [dayTasks, setDayTasks] = useState<DayTask[]>([])
  const [weekTasks, setWeekTasks] = useState<WeekTask[]>([])
  const [monthTasks, setMonthTasks] = useState<MonthTask[]>([])
  const [yearTasks, setYearTasks] = useState<YearTask[]>([])
  const [pinnedItems, setPinnedItems] = useState<PinnedItem[]>([])
  const [favoriteItems, setFavoriteItems] = useState<FavoriteItem[]>([])
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const [
        tasksData,
        pinnedItemsData,
        favoriteItemsData,
        boardsData
      ] = await Promise.all([
        dataService.getTasks(),
        dataService.getPinnedItems(),
        dataService.getFavoriteItems(),
        dataService.getBoards()
      ])

      // 检查是否需要数据迁移
      const needsMigrationTasks = tasksData.filter(needsMigration)
      
      let finalTasksData = tasksData
      if (needsMigrationTasks.length > 0) {
        console.log(`正在迁移 ${needsMigrationTasks.length} 个任务到新的时间字段格式...`)
        
        // 执行迁移
        const migratedTasks = migrateAllTasks(tasksData)
        
        // 批量更新到数据库
        for (const migratedTask of migratedTasks) {
          if (needsMigration(migratedTask)) continue // 跳过未迁移的任务
          
          await dataService.updateTask(migratedTask.id, {
            plannedYear: migratedTask.plannedYear,
            plannedMonth: migratedTask.plannedMonth,
            plannedWeek: migratedTask.plannedWeek,
            plannedDay: migratedTask.plannedDay
          })
        }
        
        finalTasksData = migratedTasks
        console.log('数据迁移完成!')
      }

      setTasks(finalTasksData)
      setDayTasks(finalTasksData.filter(task => task.horizon === 'days') as DayTask[])
      setWeekTasks(finalTasksData.filter(task => task.horizon === 'weeks') as WeekTask[])
      setMonthTasks(finalTasksData.filter(task => task.horizon === 'months') as MonthTask[])
      setYearTasks(finalTasksData.filter(task => task.horizon === 'years') as YearTask[])
      setPinnedItems(pinnedItemsData)
      setFavoriteItems(favoriteItemsData)
      setBoards(boardsData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshData()
  }, [])

  const createTask = async (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }): Promise<Task> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      
      // 根据horizon确定精度
      let precision: 'day' | 'week' | 'month' | 'year'
      switch (task.horizon) {
        case 'days': precision = 'day'; break
        case 'weeks': precision = 'week'; break
        case 'months': precision = 'month'; break
        case 'years': precision = 'year'; break
        default: precision = 'day'
      }
      
      const timeFields = createTaskTimeFields(referenceDate, precision)
      
      const taskWithDefaults = {
        ...task,
        ...timeFields
      }
      
      // 移除辅助字段
      delete (taskWithDefaults as any).defaultDate
      
      const newTask = await dataService.createTask(taskWithDefaults)
      await refreshData()
      return newTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
      throw err
    }
  }

  const createDayTask = async (task: Omit<DayTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }): Promise<DayTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'day')
      
      // 确保层级字段有默认值，并添加时间字段
      const taskWithDefaults = {
        ...task,
        horizon: 'days' as const,
        ...timeFields,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      
      // 移除辅助字段
      delete (taskWithDefaults as any).defaultDate
      
      const newTask = await dataService.createTask(taskWithDefaults)
      // Incremental update instead of full refresh to avoid component re-rendering
      setTasks(prev => [...prev, newTask])
      setDayTasks(prev => [...prev, newTask as DayTask])
      return newTask as DayTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create day task')
      throw err
    }
  }

  const createWeekTask = async (task: Omit<WeekTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }): Promise<WeekTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'week')
      
      const taskWithDefaults = {
        ...task,
        horizon: 'weeks' as const,
        ...timeFields,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      
      // 移除辅助字段
      delete (taskWithDefaults as any).defaultDate
      
      const newTask = await dataService.createTask(taskWithDefaults)
      setTasks(prev => [...prev, newTask])
      setWeekTasks(prev => [...prev, newTask as WeekTask])
      return newTask as WeekTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create week task')
      throw err
    }
  }

  const createMonthTask = async (task: Omit<MonthTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }): Promise<MonthTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'month')
      
      const taskWithDefaults = {
        ...task,
        horizon: 'months' as const,
        ...timeFields,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      
      // 移除辅助字段
      delete (taskWithDefaults as any).defaultDate
      
      const newTask = await dataService.createTask(taskWithDefaults)
      setTasks(prev => [...prev, newTask])
      setMonthTasks(prev => [...prev, newTask as MonthTask])
      return newTask as MonthTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create month task')
      throw err
    }
  }

  const createYearTask = async (task: Omit<YearTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }): Promise<YearTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'year')
      
      const taskWithDefaults = {
        ...task,
        horizon: 'years' as const,
        ...timeFields,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      
      // 移除辅助字段
      delete (taskWithDefaults as any).defaultDate
      
      const newTask = await dataService.createTask(taskWithDefaults)
      setTasks(prev => [...prev, newTask])
      setYearTasks(prev => [...prev, newTask as YearTask])
      return newTask as YearTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create year task')
      throw err
    }
  }

  const updateTask = async (id: string, updates: Partial<Task>) => {
    try {
      await dataService.updateTask(id, updates)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task')
      throw err
    }
  }

  const deleteTask = async (id: string) => {
    try {
      await dataService.deleteTask(id)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task')
      throw err
    }
  }

  const getTaskById = async (id: string) => {
    try {
      return await dataService.getTaskById(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get task')
      throw err
    }
  }

  const pinItem = async (item: Omit<PinnedItem, 'id' | 'createdAt' | 'pinnedAt'>) => {
    try {
      await dataService.createPinnedItem(item)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to pin item')
      throw err
    }
  }

  const unpinItem = async (id: string) => {
    try {
      await dataService.deletePinnedItem(id)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unpin item')
      throw err
    }
  }

  const favoriteItem = async (item: Omit<FavoriteItem, 'id' | 'createdAt' | 'favoritedAt'>) => {
    try {
      await dataService.createFavoriteItem(item)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to favorite item')
      throw err
    }
  }

  const unfavoriteItem = async (id: string) => {
    try {
      await dataService.deleteFavoriteItem(id)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unfavorite item')
      throw err
    }
  }

  const createBoard = async (board: Omit<Board, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await dataService.createBoard(board)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create board')
      throw err
    }
  }

  const updateBoard = async (id: string, updates: Partial<Board>) => {
    try {
      await dataService.updateBoard(id, updates)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update board')
      throw err
    }
  }

  const deleteBoard = async (id: string) => {
    try {
      await dataService.deleteBoard(id)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete board')
      throw err
    }
  }

  const getActivityLogs = async (limit: number = 50, offset: number = 0): Promise<ActivityLog[]> => {
    try {
      return await dataService.getActivityLogs(limit, offset)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get activity logs')
      throw err
    }
  }

  // 层级管理方法实现
  const createSubTask = async (parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay'> & { defaultDate?: Date }): Promise<Task> => {
    try {
      // 获取父任务信息以确定时间字段
      const parentTask = await dataService.getTaskById(parentId)
      if (!parentTask) {
        throw new Error('Parent task not found')
      }

      // 子任务继承父任务的时间字段
      const taskWithTimeFields = {
        ...taskData,
        plannedYear: parentTask.plannedYear,
        plannedMonth: parentTask.plannedMonth,
        plannedWeek: parentTask.plannedWeek,
        plannedDay: parentTask.plannedDay
      }

      // 移除辅助字段
      delete (taskWithTimeFields as any).defaultDate

      const newTask = await dataService.createSubTask(parentId, taskWithTimeFields)
      
      // 1. 更新全局任务列表：添加新子任务 + 同步更新父任务的 childrenIds
      setTasks(prev => {
        const updatedTasks = prev.map(task => 
          task.id === parentId 
            ? { ...task, childrenIds: [...(task.childrenIds || []), newTask.id] }
            : task
        )
        return [...updatedTasks, newTask]
      })
      
      // 2. 根据horizon更新对应的任务列表，同样需要同步更新父任务
      switch (newTask.horizon) {
        case 'days':
          setDayTasks(prev => {
            const updatedTasks = prev.map(task => 
              task.id === parentId 
                ? { ...task, childrenIds: [...(task.childrenIds || []), newTask.id] }
                : task
            )
            return [...updatedTasks, newTask as DayTask]
          })
          break
        case 'weeks':
          setWeekTasks(prev => {
            const updatedTasks = prev.map(task => 
              task.id === parentId 
                ? { ...task, childrenIds: [...(task.childrenIds || []), newTask.id] }
                : task
            )
            return [...updatedTasks, newTask as WeekTask]
          })
          break
        case 'months':
          setMonthTasks(prev => {
            const updatedTasks = prev.map(task => 
              task.id === parentId 
                ? { ...task, childrenIds: [...(task.childrenIds || []), newTask.id] }
                : task
            )
            return [...updatedTasks, newTask as MonthTask]
          })
          break
        case 'years':
          setYearTasks(prev => {
            const updatedTasks = prev.map(task => 
              task.id === parentId 
                ? { ...task, childrenIds: [...(task.childrenIds || []), newTask.id] }
                : task
            )
            return [...updatedTasks, newTask as YearTask]
          })
          break
      }
      return newTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sub task')
      throw err
    }
  }

  const getChildTasks = async (parentId: string): Promise<Task[]> => {
    try {
      return await dataService.getChildTasks(parentId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get child tasks')
      throw err
    }
  }

  const getRootTasks = async (): Promise<Task[]> => {
    try {
      return await dataService.getRootTasks()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get root tasks')
      throw err
    }
  }

  const moveTaskToParent = async (taskId: string, newParentId?: string): Promise<void> => {
    try {
      await dataService.moveTaskToParent(taskId, newParentId)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move task')
      throw err
    }
  }

  const value: DataContextType = {
    tasks,
    dayTasks,
    weekTasks,
    monthTasks,
    yearTasks,
    pinnedItems,
    favoriteItems,
    boards,
    loading,
    error,
    refreshData,
    createTask,
    createDayTask,
    createWeekTask,
    createMonthTask,
    createYearTask,
    updateTask,
    deleteTask,
    getTaskById,
    createSubTask,
    getChildTasks,
    getRootTasks,
    moveTaskToParent,
    pinItem,
    unpinItem,
    favoriteItem,
    unfavoriteItem,
    createBoard,
    updateBoard,
    deleteBoard,
    getActivityLogs
  }

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  )
}