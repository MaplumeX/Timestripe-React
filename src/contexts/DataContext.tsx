import React, { createContext, useContext, useEffect, useState } from 'react'
import { Task, TimeBlock, DailyGoal, WeeklyGoal, MonthlyGoal, YearlyGoal, LifeGoal } from '../types'
import { dataService } from '../services/DataService'

interface DataContextType {
  tasks: Task[]
  timeBlocks: TimeBlock[]
  dailyGoals: DailyGoal[]
  weeklyGoals: WeeklyGoal[]
  monthlyGoals: MonthlyGoal[]
  yearlyGoals: YearlyGoal[]
  lifeGoals: LifeGoal[]
  loading: boolean
  error: string | null
  refreshData: () => Promise<void>
  createTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Task>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  getTaskById: (id: string) => Promise<Task | null>
  createTimeBlock: (timeBlock: Omit<TimeBlock, 'id'>) => Promise<void>
  updateTimeBlock: (id: string, updates: Partial<TimeBlock>) => Promise<void>
  deleteTimeBlock: (id: string) => Promise<void>
  createDailyGoal: (goal: Omit<DailyGoal, 'id' | 'createdAt'>) => Promise<void>
  createWeeklyGoal: (goal: Omit<WeeklyGoal, 'id' | 'createdAt'>) => Promise<void>
  createMonthlyGoal: (goal: Omit<MonthlyGoal, 'id' | 'createdAt'>) => Promise<void>
  createYearlyGoal: (goal: Omit<YearlyGoal, 'id' | 'createdAt'>) => Promise<void>
  createLifeGoal: (goal: Omit<LifeGoal, 'id' | 'createdAt'>) => Promise<void>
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
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([])
  const [dailyGoals, setDailyGoals] = useState<DailyGoal[]>([])
  const [weeklyGoals, setWeeklyGoals] = useState<WeeklyGoal[]>([])
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoal[]>([])
  const [yearlyGoals, setYearlyGoals] = useState<YearlyGoal[]>([])
  const [lifeGoals, setLifeGoals] = useState<LifeGoal[]>([])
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
        lifeGoalsData
      ] = await Promise.all([
        dataService.getTasks(),
        dataService.getTimeBlocks(),
        dataService.getDailyGoals(),
        dataService.getWeeklyGoals(),
        dataService.getMonthlyGoals(),
        dataService.getYearlyGoals(),
        dataService.getLifeGoals()
      ])

      setTasks(tasksData)
      setTimeBlocks(timeBlocksData)
      setDailyGoals(dailyGoalsData)
      setWeeklyGoals(weeklyGoalsData)
      setMonthlyGoals(monthlyGoalsData)
      setYearlyGoals(yearlyGoalsData)
      setLifeGoals(lifeGoalsData)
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

  const value: DataContextType = {
    tasks,
    timeBlocks,
    dailyGoals,
    weeklyGoals,
    monthlyGoals,
    yearlyGoals,
    lifeGoals,
    loading,
    error,
    refreshData,
    createTask,
    updateTask,
    deleteTask,
    getTaskById,
    createTimeBlock,
    updateTimeBlock,
    deleteTimeBlock,
    createDailyGoal,
    createWeeklyGoal,
    createMonthlyGoal,
    createYearlyGoal,
    createLifeGoal
  }

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  )
}