import React, { createContext, useContext, useEffect, useState, useMemo } from 'react'
import { Task, DayTask, WeekTask, MonthTask, YearTask, PinnedItem, FavoriteItem, Board, ActivityLog, Workspace, WorkspaceStats } from '../types'
import { dataService } from '../services/DataService'
import { createTaskTimeFields } from '../utils/taskTimeUtils'
import { migrateAllTasks, needsMigration, migrateAllTasksToWorkspace, needsWorkspaceMigration } from '../utils/dataMigration'

interface DataContextType {
  tasks: Task[]
  dayTasks: DayTask[]
  weekTasks: WeekTask[]
  monthTasks: MonthTask[]
  yearTasks: YearTask[]
  pinnedTasks: Task[]  // 添加收藏任务计算属性
  pinnedItems: PinnedItem[]
  favoriteItems: FavoriteItem[]
  boards: Board[]
  workspaces: Workspace[]
  activeWorkspaceId: string
  loading: boolean
  error: string | null
  refreshData: () => Promise<void>
  createTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<Task>
  createDayTask: (task: Omit<DayTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<DayTask>
  createWeekTask: (task: Omit<WeekTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<WeekTask>
  createMonthTask: (task: Omit<MonthTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<MonthTask>
  createYearTask: (task: Omit<YearTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<YearTask>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  getTaskById: (id: string) => Promise<Task | null>
  // 层级管理方法
  createSubTask: (parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<Task>
  getChildTasks: (parentId: string) => Promise<Task[]>
  getRootTasks: () => Promise<Task[]>
  moveTaskToParent: (taskId: string, newParentId?: string) => Promise<void>
  // 收藏任务管理方法
  toggleTaskPin: (taskId: string) => Promise<void>
  pinItem: (item: Omit<PinnedItem, 'id' | 'createdAt' | 'pinnedAt'>) => Promise<void>
  unpinItem: (id: string) => Promise<void>
  favoriteItem: (item: Omit<FavoriteItem, 'id' | 'createdAt' | 'favoritedAt'>) => Promise<void>
  unfavoriteItem: (id: string) => Promise<void>
  createBoard: (board: Omit<Board, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>
  updateBoard: (id: string, updates: Partial<Board>) => Promise<void>
  deleteBoard: (id: string) => Promise<void>
  // Activity Log methods
  getActivityLogs: (limit?: number, offset?: number) => Promise<ActivityLog[]>
  getActivityLogsByWorkspace: (workspaceId: string, limit?: number, offset?: number) => Promise<ActivityLog[]>
  // Workspace methods
  createWorkspace: (workspace: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Workspace>
  updateWorkspace: (id: string, updates: Partial<Workspace>) => Promise<void>
  deleteWorkspace: (id: string) => Promise<void>
  switchWorkspace: (workspaceId: string) => Promise<void>
  getWorkspaceStats: (workspaceId: string) => Promise<WorkspaceStats>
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
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('default')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // 首先加载工作空间信息
      const workspacesData = await dataService.getWorkspaces()
      
      // 确保有默认工作空间
      let currentActiveWorkspaceId = activeWorkspaceId
      let defaultWorkspace: Workspace | null = null
      
      // 检查是否有多个默认工作空间（数据不一致问题）
      const defaultWorkspaces = workspacesData.filter(w => w.isDefault)
      if (defaultWorkspaces.length > 1) {
        // 发现多个默认工作空间，正在清理...
        // 保留第一个默认工作空间，删除其他的
        for (let i = 1; i < defaultWorkspaces.length; i++) {
          await dataService.deleteWorkspace(defaultWorkspaces[i].id)
        }
        // 重新加载工作空间数据
        const cleanedWorkspaces = await dataService.getWorkspaces()
        workspacesData.length = 0
        workspacesData.push(...cleanedWorkspaces)
      }
      
      if (workspacesData.length === 0) {
        defaultWorkspace = await dataService.ensureDefaultWorkspace()
        workspacesData.push(defaultWorkspace)
        currentActiveWorkspaceId = defaultWorkspace.id
        setActiveWorkspaceId(defaultWorkspace.id)
      } else {
        // 寻找默认工作空间
        defaultWorkspace = workspacesData.find(w => w.isDefault) || workspacesData[0]
        if (!workspacesData.find(w => w.id === activeWorkspaceId)) {
          // 如果当前活跃工作空间不存在，切换到第一个可用工作空间
          currentActiveWorkspaceId = workspacesData[0].id
          setActiveWorkspaceId(workspacesData[0].id)
        }
      }

      // 检查是否需要工作空间迁移 - 获取所有任务进行检查
      const allTasks = await dataService.getTasks()
      const needsWorkspaceMigrationTasks = allTasks.filter(needsWorkspaceMigration)
      
      if (needsWorkspaceMigrationTasks.length > 0) {
        // 正在迁移 ${needsWorkspaceMigrationTasks.length} 个任务到默认工作空间...
        
        // 执行工作空间迁移
        const migratedTasks = migrateAllTasksToWorkspace(allTasks, defaultWorkspace.id)
        
        // 批量更新到数据库
        for (const migratedTask of migratedTasks) {
          if (needsWorkspaceMigration(allTasks.find(t => t.id === migratedTask.id)!)) {
            await dataService.updateTask(migratedTask.id, {
              workspaceId: migratedTask.workspaceId
            })
          }
        }
        
        // 工作空间迁移完成!
      }

      const [
        tasksData,
        pinnedItemsData,
        favoriteItemsData,
        boardsData
      ] = await Promise.all([
        dataService.getTasksByWorkspace(currentActiveWorkspaceId), // 只获取当前工作空间的任务
        dataService.getPinnedItems(),
        dataService.getFavoriteItems(),
        dataService.getBoards()
      ])

      // 检查是否需要数据迁移
      const needsMigrationTasks = tasksData.filter(needsMigration)
      
      let finalTasksData = tasksData
      if (needsMigrationTasks.length > 0) {
        // 正在迁移 ${needsMigrationTasks.length} 个任务到新的时间字段格式...
        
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
        // 数据迁移完成!
      }

      setTasks(finalTasksData)
      setDayTasks(finalTasksData.filter(task => task.horizon === 'days') as DayTask[])
      setWeekTasks(finalTasksData.filter(task => task.horizon === 'weeks') as WeekTask[])
      setMonthTasks(finalTasksData.filter(task => task.horizon === 'months') as MonthTask[])
      setYearTasks(finalTasksData.filter(task => task.horizon === 'years') as YearTask[])
      setPinnedItems(pinnedItemsData)
      setFavoriteItems(favoriteItemsData)
      setBoards(boardsData)
      setWorkspaces(workspacesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshData()
  }, [])

  // 计算收藏任务列表
  const pinnedTasks = useMemo(() => {
    return tasks.filter(task => task.isPinned === true)
  }, [tasks])

  const createTask = async (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<Task> => {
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
        ...timeFields,
        workspaceId: activeWorkspaceId  // 添加当前活跃工作空间ID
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

  const createDayTask = async (task: Omit<DayTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<DayTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'day')
      
      // 确保层级字段有默认值，并添加时间字段
      const taskWithDefaults = {
        ...task,
        horizon: 'days' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: task.childrenIds || [],
        level: task.level || 0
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

  const createWeekTask = async (task: Omit<WeekTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<WeekTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'week')
      
      const taskWithDefaults = {
        ...task,
        horizon: 'weeks' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: task.childrenIds || [],
        level: task.level || 0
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

  const createMonthTask = async (task: Omit<MonthTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<MonthTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'month')
      
      const taskWithDefaults = {
        ...task,
        horizon: 'months' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: task.childrenIds || [],
        level: task.level || 0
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

  const createYearTask = async (task: Omit<YearTask, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<YearTask> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (task as any).defaultDate || new Date()
      const timeFields = createTaskTimeFields(referenceDate, 'year')
      
      const taskWithDefaults = {
        ...task,
        horizon: 'years' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: task.childrenIds || [],
        level: task.level || 0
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

  const getActivityLogsByWorkspace = async (workspaceId: string, limit: number = 50, offset: number = 0): Promise<ActivityLog[]> => {
    try {
      return await dataService.getActivityLogsByWorkspace(workspaceId, limit, offset)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get activity logs by workspace')
      throw err
    }
  }

  // 层级管理方法实现
  const createSubTask = async (parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<Task> => {
    try {
      // 获取父任务信息以确定时间字段
      const parentTask = await dataService.getTaskById(parentId)
      if (!parentTask) {
        throw new Error('Parent task not found')
      }

      // 子任务继承父任务的时间字段和工作空间
      const taskWithTimeFields = {
        ...taskData,
        plannedYear: parentTask.plannedYear,
        plannedMonth: parentTask.plannedMonth,
        plannedWeek: parentTask.plannedWeek,
        plannedDay: parentTask.plannedDay,
        workspaceId: parentTask.workspaceId  // 继承父任务的工作空间ID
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

  // 收藏任务切换方法（性能优化版）
  const toggleTaskPin = async (taskId: string): Promise<void> => {
    try {
      // 获取当前任务
      const currentTask = tasks.find(t => t.id === taskId)
      if (!currentTask) {
        throw new Error('Task not found')
      }
      
      const newPinnedState = !currentTask.isPinned
      
      // 更新数据库
      await dataService.updateTask(taskId, {
        isPinned: newPinnedState
      })
      
      // 🟢 增量更新：只更新相关任务，避免全量刷新
      const updatedTask = { ...currentTask, isPinned: newPinnedState, updatedAt: new Date() }
      
      // 更新主任务列表
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t))
      
      // 根据任务类型更新对应的分类任务列表
      switch (updatedTask.horizon) {
        case 'days':
          setDayTasks(prev => prev.map(t => t.id === taskId ? updatedTask as DayTask : t))
          break
        case 'weeks':
          setWeekTasks(prev => prev.map(t => t.id === taskId ? updatedTask as WeekTask : t))
          break
        case 'months':
          setMonthTasks(prev => prev.map(t => t.id === taskId ? updatedTask as MonthTask : t))
          break
        case 'years':
          setYearTasks(prev => prev.map(t => t.id === taskId ? updatedTask as YearTask : t))
          break
      }
      
      // pinnedTasks 会通过 useMemo 自动重新计算
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle task pin')
      throw err
    }
  }

  // 工作空间管理方法
  const createWorkspace = async (workspaceData: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Promise<Workspace> => {
    try {
      const workspace = await dataService.createWorkspace(workspaceData)
      setWorkspaces(prev => [...prev, workspace])
      return workspace
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create workspace')
      throw err
    }
  }

  const updateWorkspace = async (id: string, updates: Partial<Workspace>): Promise<void> => {
    try {
      await dataService.updateWorkspace(id, updates)
      setWorkspaces(prev => prev.map(w => w.id === id ? { ...w, ...updates } : w))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update workspace')
      throw err
    }
  }

  const deleteWorkspace = async (id: string): Promise<void> => {
    try {
      await dataService.deleteWorkspace(id)
      
      // 更新工作空间列表
      const updatedWorkspaces = workspaces.filter(w => w.id !== id)
      setWorkspaces(updatedWorkspaces)
      
      // 如果删除的是当前活跃工作空间，切换到第一个可用工作空间
      if (activeWorkspaceId === id && updatedWorkspaces.length > 0) {
        const newActiveWorkspace = updatedWorkspaces[0]
        setActiveWorkspaceId(newActiveWorkspace.id)
        // 只刷新任务数据，不需要重新初始化工作空间
        const tasksData = await dataService.getTasksByWorkspace(newActiveWorkspace.id)
        setTasks(tasksData)
        setDayTasks(tasksData.filter(task => task.horizon === 'days') as DayTask[])
        setWeekTasks(tasksData.filter(task => task.horizon === 'weeks') as WeekTask[])
        setMonthTasks(tasksData.filter(task => task.horizon === 'months') as MonthTask[])
        setYearTasks(tasksData.filter(task => task.horizon === 'years') as YearTask[])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete workspace')
      throw err
    }
  }

  const switchWorkspace = async (workspaceId: string): Promise<void> => {
    try {
      setActiveWorkspaceId(workspaceId)
      // 切换工作空间后刷新数据以显示该工作空间的任务
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to switch workspace')
      throw err
    }
  }

  const getWorkspaceStats = async (workspaceId: string): Promise<WorkspaceStats> => {
    try {
      return await dataService.getWorkspaceStats(workspaceId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get workspace stats')
      throw err
    }
  }

  const value: DataContextType = {
    tasks,
    dayTasks,
    weekTasks,
    monthTasks,
    yearTasks,
    pinnedTasks,
    pinnedItems,
    favoriteItems,
    boards,
    workspaces,
    activeWorkspaceId,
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
    toggleTaskPin,
    pinItem,
    unpinItem,
    favoriteItem,
    unfavoriteItem,
    createBoard,
    updateBoard,
    deleteBoard,
    getActivityLogs,
    getActivityLogsByWorkspace,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    switchWorkspace,
    getWorkspaceStats
  }

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  )
}