import React, { createContext, useContext, useEffect, useState } from 'react'
import { Task, DayTask, WeekTask, MonthTask, YearTask, TimeBlock, DailyGoal, WeeklyGoal, MonthlyGoal, YearlyGoal, LifeGoal, PinnedItem, FavoriteItem, Board, ActivityLog } from '../types'
import { dataService } from '../services/DataService'

interface DataContextType {
  tasks: Task[]
  dayTasks: DayTask[]
  weekTasks: WeekTask[]
  monthTasks: MonthTask[]
  yearTasks: YearTask[]
  timeBlocks: TimeBlock[]
  dailyGoals: DailyGoal[]
  weeklyGoals: WeeklyGoal[]
  monthlyGoals: MonthlyGoal[]
  yearlyGoals: YearlyGoal[]
  lifeGoals: LifeGoal[]
  pinnedItems: PinnedItem[]
  favoriteItems: FavoriteItem[]
  boards: Board[]
  loading: boolean
  error: string | null
  refreshData: () => Promise<void>
  createTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Task>
  createDayTask: (task: Omit<DayTask, 'id' | 'createdAt' | 'updatedAt'>) => Promise<DayTask>
  createWeekTask: (task: Omit<WeekTask, 'id' | 'createdAt' | 'updatedAt'>) => Promise<WeekTask>
  createMonthTask: (task: Omit<MonthTask, 'id' | 'createdAt' | 'updatedAt'>) => Promise<MonthTask>
  createYearTask: (task: Omit<YearTask, 'id' | 'createdAt' | 'updatedAt'>) => Promise<YearTask>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  getTaskById: (id: string) => Promise<Task | null>
  // 层级管理方法
  createSubTask: (parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder'>) => Promise<Task>
  getChildTasks: (parentId: string) => Promise<Task[]>
  getRootTasks: () => Promise<Task[]>
  moveTaskToParent: (taskId: string, newParentId?: string) => Promise<void>
  createTimeBlock: (timeBlock: Omit<TimeBlock, 'id'>) => Promise<void>
  updateTimeBlock: (id: string, updates: Partial<TimeBlock>) => Promise<void>
  deleteTimeBlock: (id: string) => Promise<void>
  createDailyGoal: (goal: Omit<DailyGoal, 'id' | 'createdAt'>) => Promise<void>
  createWeeklyGoal: (goal: Omit<WeeklyGoal, 'id' | 'createdAt'>) => Promise<void>
  createMonthlyGoal: (goal: Omit<MonthlyGoal, 'id' | 'createdAt'>) => Promise<void>
  createYearlyGoal: (goal: Omit<YearlyGoal, 'id' | 'createdAt'>) => Promise<void>
  createLifeGoal: (goal: Omit<LifeGoal, 'id' | 'createdAt'>) => Promise<void>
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
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([])
  const [dailyGoals, setDailyGoals] = useState<DailyGoal[]>([])
  const [weeklyGoals, setWeeklyGoals] = useState<WeeklyGoal[]>([])
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoal[]>([])
  const [yearlyGoals, setYearlyGoals] = useState<YearlyGoal[]>([])
  const [lifeGoals, setLifeGoals] = useState<LifeGoal[]>([])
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
        timeBlocksData,
        dailyGoalsData,
        weeklyGoalsData,
        monthlyGoalsData,
        yearlyGoalsData,
        lifeGoalsData,
        pinnedItemsData,
        favoriteItemsData,
        boardsData
      ] = await Promise.all([
        dataService.getTasks(),
        dataService.getTimeBlocks(),
        dataService.getDailyGoals(),
        dataService.getWeeklyGoals(),
        dataService.getMonthlyGoals(),
        dataService.getYearlyGoals(),
        dataService.getLifeGoals(),
        dataService.getPinnedItems(),
        dataService.getFavoriteItems(),
        dataService.getBoards()
      ])

      setTasks(tasksData)
      setDayTasks(tasksData.filter(task => task.horizon === 'days') as DayTask[])
      setWeekTasks(tasksData.filter(task => task.horizon === 'weeks') as WeekTask[])
      setMonthTasks(tasksData.filter(task => task.horizon === 'months') as MonthTask[])
      setYearTasks(tasksData.filter(task => task.horizon === 'years') as YearTask[])
      setTimeBlocks(timeBlocksData)
      setDailyGoals(dailyGoalsData)
      setWeeklyGoals(weeklyGoalsData)
      setMonthlyGoals(monthlyGoalsData)
      setYearlyGoals(yearlyGoalsData)
      setLifeGoals(lifeGoalsData)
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

  const createTask = async (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> => {
    try {
      const newTask = await dataService.createTask(task)
      await refreshData()
      return newTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
      throw err
    }
  }

  const createDayTask = async (task: Omit<DayTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<DayTask> => {
    try {
      // 确保层级字段有默认值
      const taskWithDefaults = {
        ...task,
        horizon: 'days' as const,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      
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

  const createWeekTask = async (task: Omit<WeekTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<WeekTask> => {
    try {
      const taskWithDefaults = {
        ...task,
        horizon: 'weeks' as const,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      const newTask = await dataService.createTask(taskWithDefaults)
      setTasks(prev => [...prev, newTask])
      setWeekTasks(prev => [...prev, newTask as WeekTask])
      return newTask as WeekTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create week task')
      throw err
    }
  }

  const createMonthTask = async (task: Omit<MonthTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<MonthTask> => {
    try {
      const taskWithDefaults = {
        ...task,
        horizon: 'months' as const,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
      const newTask = await dataService.createTask(taskWithDefaults)
      setTasks(prev => [...prev, newTask])
      setMonthTasks(prev => [...prev, newTask as MonthTask])
      return newTask as MonthTask
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create month task')
      throw err
    }
  }

  const createYearTask = async (task: Omit<YearTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<YearTask> => {
    try {
      const taskWithDefaults = {
        ...task,
        horizon: 'years' as const,
        childrenIds: task.childrenIds || [],
        level: task.level || 0,
        sortOrder: task.sortOrder || 0
      }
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

  const createTimeBlock = async (timeBlock: Omit<TimeBlock, 'id'>) => {
    try {
      await dataService.createTimeBlock(timeBlock)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create time block')
      throw err
    }
  }

  const updateTimeBlock = async (id: string, updates: Partial<TimeBlock>) => {
    try {
      await dataService.updateTimeBlock(id, updates)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update time block')
      throw err
    }
  }

  const deleteTimeBlock = async (id: string) => {
    try {
      await dataService.deleteTimeBlock(id)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete time block')
      throw err
    }
  }

  const createDailyGoal = async (goal: Omit<DailyGoal, 'id' | 'createdAt'>) => {
    try {
      await dataService.createDailyGoal(goal)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create daily goal')
      throw err
    }
  }

  const createWeeklyGoal = async (goal: Omit<WeeklyGoal, 'id' | 'createdAt'>) => {
    try {
      await dataService.createWeeklyGoal(goal)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create weekly goal')
      throw err
    }
  }

  const createMonthlyGoal = async (goal: Omit<MonthlyGoal, 'id' | 'createdAt'>) => {
    try {
      await dataService.createMonthlyGoal(goal)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create monthly goal')
      throw err
    }
  }

  const createYearlyGoal = async (goal: Omit<YearlyGoal, 'id' | 'createdAt'>) => {
    try {
      await dataService.createYearlyGoal(goal)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create yearly goal')
      throw err
    }
  }

  const createLifeGoal = async (goal: Omit<LifeGoal, 'id' | 'createdAt'>) => {
    try {
      await dataService.createLifeGoal(goal)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create life goal')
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
  const createSubTask = async (parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder'>): Promise<Task> => {
    try {
      const newTask = await dataService.createSubTask(parentId, taskData)
      await refreshData()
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
    timeBlocks,
    dailyGoals,
    weeklyGoals,
    monthlyGoals,
    yearlyGoals,
    lifeGoals,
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
    createTimeBlock,
    updateTimeBlock,
    deleteTimeBlock,
    createDailyGoal,
    createWeeklyGoal,
    createMonthlyGoal,
    createYearlyGoal,
    createLifeGoal,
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