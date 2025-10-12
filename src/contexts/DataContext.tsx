import React, { createContext, useContext, useEffect, useState, useMemo, useRef, useCallback } from 'react'
import { Goal, DayGoal, WeekGoal, MonthGoal, YearGoal, PinnedItem, FavoriteItem, ActivityLog, Workspace, WorkspaceStats } from '../types'
import { dataService } from '../services/DataService'
import { createGoalTimeFields } from '../utils/goalTimeUtils'

interface DataContextType {
  goals: Goal[]
  dayGoals: DayGoal[]
  weekGoals: WeekGoal[]
  monthGoals: MonthGoal[]
  yearGoals: YearGoal[]
  pinnedGoals: Goal[]  // 添加收藏目标计算属性
  pinnedItems: PinnedItem[]
  favoriteItems: FavoriteItem[]
  workspaces: Workspace[]
  activeWorkspaceId: number
  loading: boolean
  error: string | null
  refreshData: (options?: { silent?: boolean }) => Promise<void>
  createGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<Goal>
  createDayGoal: (goal: Omit<DayGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<DayGoal>
  createWeekGoal: (goal: Omit<WeekGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<WeekGoal>
  createMonthGoal: (goal: Omit<MonthGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<MonthGoal>
  createYearGoal: (goal: Omit<YearGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<YearGoal>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  deleteGoal: (id: string) => Promise<void>
  getGoalById: (id: string) => Promise<Goal | null>
  // 层级管理方法
  createSubGoal: (parentId: string, goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }) => Promise<Goal>
  getChildGoals: (parentId: string) => Promise<Goal[]>
  getRootGoals: () => Promise<Goal[]>
  moveGoalToParent: (goalId: string, newParentId?: string) => Promise<void>
  // 收藏目标管理方法
  toggleGoalPin: (goalId: string) => Promise<void>
  pinItem: (item: Omit<PinnedItem, 'id' | 'createdAt' | 'pinnedAt'>) => Promise<void>
  unpinItem: (id: string) => Promise<void>
  favoriteItem: (item: Omit<FavoriteItem, 'id' | 'createdAt' | 'favoritedAt'>) => Promise<void>
  unfavoriteItem: (id: string) => Promise<void>
  // Activity Log methods
  getActivityLogs: (limit?: number, offset?: number) => Promise<ActivityLog[]>
  getActivityLogsByWorkspace: (workspaceId: number, limit?: number, offset?: number) => Promise<ActivityLog[]>
  // Workspace methods
  createWorkspace: (workspace: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Workspace>
  updateWorkspace: (id: number, updates: Partial<Workspace>) => Promise<void>
  deleteWorkspace: (id: number) => Promise<void>
  switchWorkspace: (workspaceId: number) => Promise<void>
  getWorkspaceStats: (workspaceId: number) => Promise<WorkspaceStats>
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
  const [goals, setGoals] = useState<Goal[]>([])
  const [dayGoals, setDayGoals] = useState<DayGoal[]>([])
  const [weekGoals, setWeekGoals] = useState<WeekGoal[]>([])
  const [monthGoals, setMonthGoals] = useState<MonthGoal[]>([])
  const [yearGoals, setYearGoals] = useState<YearGoal[]>([])
  const [pinnedItems, setPinnedItems] = useState<PinnedItem[]>([])
  const [favoriteItems, setFavoriteItems] = useState<FavoriteItem[]>([])
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<number>(() => {
    // 从 localStorage 恢复上次选择的工作空间
    const saved = localStorage.getItem('activeWorkspaceId')
    const parsed = saved !== null ? Number(saved) : NaN
    return Number.isFinite(parsed) ? parsed : 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 🔒 防止React.StrictMode导致的双重初始化
  const initRef = useRef(false)

  const refreshData = async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true
    try {
      if (!silent) setLoading(true)
      setError(null)

      // 加载工作空间信息
      let workspacesData = await dataService.getWorkspaces()

      // 确保至少有一个工作空间
      if (workspacesData.length === 0) {
        const newWorkspace = await dataService.createDefaultWorkspace()
        workspacesData = [newWorkspace]
        setActiveWorkspaceId(newWorkspace.id)
        localStorage.setItem('activeWorkspaceId', String(newWorkspace.id))
      }

      // 验证 activeWorkspaceId 有效性
      let currentActiveWorkspaceId = activeWorkspaceId
      if (!workspacesData.find(w => w.id === activeWorkspaceId)) {
        // 如果当前活跃工作空间不存在，切换到第一个可用工作空间
        currentActiveWorkspaceId = workspacesData[0].id
        setActiveWorkspaceId(currentActiveWorkspaceId)
        localStorage.setItem('activeWorkspaceId', String(currentActiveWorkspaceId))
      }

      const [
        goalsData,
        pinnedItemsData,
        favoriteItemsData
      ] = await Promise.all([
        dataService.getGoalsByWorkspace(currentActiveWorkspaceId), // 只获取当前工作空间的目标
        dataService.getPinnedItems(),
        dataService.getFavoriteItems()
      ])

      setGoals(goalsData)
      setDayGoals(goalsData.filter(goal => goal.horizon === 'days') as DayGoal[])
      setWeekGoals(goalsData.filter(goal => goal.horizon === 'weeks') as WeekGoal[])
      setMonthGoals(goalsData.filter(goal => goal.horizon === 'months') as MonthGoal[])
      setYearGoals(goalsData.filter(goal => goal.horizon === 'years') as YearGoal[])
      setPinnedItems(pinnedItemsData)
      setFavoriteItems(favoriteItemsData)
      setWorkspaces(workspacesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  // 增量应用来自同步的变更，避免全量刷新引发的广泛重渲染
  const applyIncrementalChanges = useCallback(async (detail: {
    goals?: { upserted?: string[]; deleted?: string[] }
    workspaces?: { upserted?: number[]; deleted?: number[] }
    activities?: { pulled?: number }
  }) => {
    try {
      // Goals: upsert
      const upsertGoalIds = detail?.goals?.upserted || []
      if (upsertGoalIds.length > 0) {
        const updatedGoals = (await Promise.all(upsertGoalIds.map(id => dataService.getGoalById(id))))
          .filter(Boolean) as Goal[]
        if (updatedGoals.length > 0) {
          setGoals(prev => {
            const map = new Map(prev.map(g => [g.id, g]))
            for (const g of updatedGoals) map.set(g.id, g)
            return Array.from(map.values())
          })
          // 按 horizon 更新派生列表
          setDayGoals(prev => {
            const ids = new Set(updatedGoals.filter(g => g.horizon === 'days').map(g => g.id))
            const cleaned = prev.filter(g => !ids.has(g.id))
            const toAdd = updatedGoals.filter(g => g.horizon === 'days') as DayGoal[]
            return [...cleaned, ...toAdd]
          })
          setWeekGoals(prev => {
            const ids = new Set(updatedGoals.filter(g => g.horizon === 'weeks').map(g => g.id))
            const cleaned = prev.filter(g => !ids.has(g.id))
            const toAdd = updatedGoals.filter(g => g.horizon === 'weeks') as WeekGoal[]
            return [...cleaned, ...toAdd]
          })
          setMonthGoals(prev => {
            const ids = new Set(updatedGoals.filter(g => g.horizon === 'months').map(g => g.id))
            const cleaned = prev.filter(g => !ids.has(g.id))
            const toAdd = updatedGoals.filter(g => g.horizon === 'months') as MonthGoal[]
            return [...cleaned, ...toAdd]
          })
          setYearGoals(prev => {
            const ids = new Set(updatedGoals.filter(g => g.horizon === 'years').map(g => g.id))
            const cleaned = prev.filter(g => !ids.has(g.id))
            const toAdd = updatedGoals.filter(g => g.horizon === 'years') as YearGoal[]
            return [...cleaned, ...toAdd]
          })
        }
      }

      // Goals: delete
      const deletedGoalIds = new Set(detail?.goals?.deleted || [])
      if (deletedGoalIds.size > 0) {
        setGoals(prev => prev.filter(g => !deletedGoalIds.has(g.id)))
        setDayGoals(prev => prev.filter(g => !deletedGoalIds.has(g.id)))
        setWeekGoals(prev => prev.filter(g => !deletedGoalIds.has(g.id)))
        setMonthGoals(prev => prev.filter(g => !deletedGoalIds.has(g.id)))
        setYearGoals(prev => prev.filter(g => !deletedGoalIds.has(g.id)))
      }

      // Workspaces: upsert
      const upsertWsIds = detail?.workspaces?.upserted || []
      if (upsertWsIds.length > 0) {
        const updated = (await Promise.all(upsertWsIds.map(id => dataService.getWorkspaceById(id))))
          .filter(Boolean) as Workspace[]
        if (updated.length > 0) {
          setWorkspaces(prev => {
            const map = new Map(prev.map(w => [w.id, w]))
            for (const w of updated) map.set(w.id, w)
            return Array.from(map.values())
          })
        }
      }

      // Workspaces: delete
      const deletedWsIds = new Set(detail?.workspaces?.deleted || [])
      if (deletedWsIds.size > 0) {
        setWorkspaces(prev => prev.filter(w => !deletedWsIds.has(w.id)))
        // 若当前工作空间被删除，切换到第一个可用项
        if (deletedWsIds.has(activeWorkspaceId)) {
          // 注意：切换逻辑简化，沿用 deleteWorkspace 的处理策略
          setTimeout(async () => {
            const all = await dataService.getWorkspaces()
            if (all.length > 0) {
              const newActive = all[0]
              setActiveWorkspaceId(newActive.id)
              localStorage.setItem('activeWorkspaceId', String(newActive.id))
              const goalsData = await dataService.getGoalsByWorkspace(newActive.id)
              setGoals(goalsData)
              setDayGoals(goalsData.filter(goal => goal.horizon === 'days') as DayGoal[])
              setWeekGoals(goalsData.filter(goal => goal.horizon === 'weeks') as WeekGoal[])
              setMonthGoals(goalsData.filter(goal => goal.horizon === 'months') as MonthGoal[])
              setYearGoals(goalsData.filter(goal => goal.horizon === 'years') as YearGoal[])
            }
          }, 0)
        }
      }
    } catch (e) {
      // 发生异常时退回到静默全量刷新以保证一致性
      await refreshData({ silent: true })
    }
  }, [activeWorkspaceId])

  useEffect(() => {
    // ✅ 防止React.StrictMode双重渲染导致的重复初始化
    // 在严格模式下,第二次渲染时initRef.current已经是true,直接跳过
    if (initRef.current) return
    initRef.current = true

    refreshData()
  }, [])

  // 监听同步完成事件，优先增量刷新；若无详情则静默全量刷新
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<any>
      const detail = ce?.detail
      if (detail && (detail.goals || detail.workspaces)) {
        applyIncrementalChanges(detail)
      } else {
        refreshData({ silent: true })
      }
    }
    window.addEventListener('timestripe:sync-updated', handler as any)
    return () => window.removeEventListener('timestripe:sync-updated', handler as any)
  }, [])

  // 计算收藏目标列表
  const pinnedGoals = useMemo(() => {
    return goals.filter(goal => goal.isPinned === true)
  }, [goals])

  const createGoal = async (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<Goal> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (goal as any).defaultDate || new Date()
      
      // 根据horizon确定精度
      let precision: 'day' | 'week' | 'month' | 'year'
      switch (goal.horizon) {
        case 'days': precision = 'day'; break
        case 'weeks': precision = 'week'; break
        case 'months': precision = 'month'; break
        case 'years': precision = 'year'; break
        default: precision = 'day'
      }
      
      const timeFields = createGoalTimeFields(referenceDate, precision)
      
      const goalWithDefaults = {
        ...goal,
        ...timeFields,
        workspaceId: activeWorkspaceId  // 添加当前活跃工作空间ID
      }
      
      // 移除辅助字段
      delete (goalWithDefaults as any).defaultDate
      
      const newGoal = await dataService.createGoal(goalWithDefaults)
      await refreshData()
      return newGoal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create goal')
      throw err
    }
  }

  const createDayGoal = async (goal: Omit<DayGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<DayGoal> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (goal as any).defaultDate || new Date()
      const timeFields = createGoalTimeFields(referenceDate, 'day')
      
      // 确保层级字段有默认值，并添加时间字段
      const goalWithDefaults = {
        ...goal,
        horizon: 'days' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: goal.childrenIds || [],
        level: goal.level || 0
      }
      
      // 移除辅助字段
      delete (goalWithDefaults as any).defaultDate
      
      const newGoal = await dataService.createGoal(goalWithDefaults)
      // Incremental update instead of full refresh to avoid component re-rendering
      setGoals(prev => [...prev, newGoal])
      setDayGoals(prev => [...prev, newGoal as DayGoal])
      return newGoal as DayGoal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create day goal')
      throw err
    }
  }

  const createWeekGoal = async (goal: Omit<WeekGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<WeekGoal> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (goal as any).defaultDate || new Date()
      const timeFields = createGoalTimeFields(referenceDate, 'week')
      
      const goalWithDefaults = {
        ...goal,
        horizon: 'weeks' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: goal.childrenIds || [],
        level: goal.level || 0
      }
      
      // 移除辅助字段
      delete (goalWithDefaults as any).defaultDate
      
      const newGoal = await dataService.createGoal(goalWithDefaults)
      setGoals(prev => [...prev, newGoal])
      setWeekGoals(prev => [...prev, newGoal as WeekGoal])
      return newGoal as WeekGoal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create week goal')
      throw err
    }
  }

  const createMonthGoal = async (goal: Omit<MonthGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<MonthGoal> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (goal as any).defaultDate || new Date()
      const timeFields = createGoalTimeFields(referenceDate, 'month')
      
      const goalWithDefaults = {
        ...goal,
        horizon: 'months' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: goal.childrenIds || [],
        level: goal.level || 0
      }
      
      // 移除辅助字段
      delete (goalWithDefaults as any).defaultDate
      
      const newGoal = await dataService.createGoal(goalWithDefaults)
      setGoals(prev => [...prev, newGoal])
      setMonthGoals(prev => [...prev, newGoal as MonthGoal])
      return newGoal as MonthGoal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create month goal')
      throw err
    }
  }

  const createYearGoal = async (goal: Omit<YearGoal, 'id' | 'createdAt' | 'updatedAt' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<YearGoal> => {
    try {
      // 如果传入了defaultDate，使用它来计算时间字段，否则使用当前时间
      const referenceDate = (goal as any).defaultDate || new Date()
      const timeFields = createGoalTimeFields(referenceDate, 'year')
      
      const goalWithDefaults = {
        ...goal,
        horizon: 'years' as const,
        ...timeFields,
        workspaceId: activeWorkspaceId,  // 添加当前活跃工作空间ID
        childrenIds: goal.childrenIds || [],
        level: goal.level || 0
      }
      
      // 移除辅助字段
      delete (goalWithDefaults as any).defaultDate
      
      const newGoal = await dataService.createGoal(goalWithDefaults)
      setGoals(prev => [...prev, newGoal])
      setYearGoals(prev => [...prev, newGoal as YearGoal])
      return newGoal as YearGoal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create year goal')
      throw err
    }
  }

  const updateGoal = async (id: string, updates: Partial<Goal>) => {
    try {
      await dataService.updateGoal(id, updates)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update goal')
      throw err
    }
  }

  const deleteGoal = async (id: string) => {
    try {
      await dataService.deleteGoal(id)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete goal')
      throw err
    }
  }

  const getGoalById = async (id: string) => {
    try {
      return await dataService.getGoalById(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get goal')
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

  const getActivityLogs = async (limit: number = 50, offset: number = 0): Promise<ActivityLog[]> => {
    try {
      return await dataService.getActivityLogs(limit, offset)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get activity logs')
      throw err
    }
  }

  const getActivityLogsByWorkspace = async (workspaceId: number, limit: number = 50, offset: number = 0): Promise<ActivityLog[]> => {
    try {
      return await dataService.getActivityLogsByWorkspace(workspaceId, limit, offset)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get activity logs by workspace')
      throw err
    }
  }

  // 层级管理方法实现
  const createSubGoal = async (parentId: string, goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder' | 'plannedYear' | 'plannedMonth' | 'plannedWeek' | 'plannedDay' | 'workspaceId'> & { defaultDate?: Date }): Promise<Goal> => {
    try {
      // 获取父目标信息以确定时间字段
      const parentGoal = await dataService.getGoalById(parentId)
      if (!parentGoal) {
        throw new Error('Parent goal not found')
      }

      // 子目标继承父目标的时间字段和工作空间
      const goalWithTimeFields = {
        ...goalData,
        plannedYear: parentGoal.plannedYear,
        plannedMonth: parentGoal.plannedMonth,
        plannedWeek: parentGoal.plannedWeek,
        plannedDay: parentGoal.plannedDay,
        workspaceId: parentGoal.workspaceId  // 继承父目标的工作空间ID
      }

      // 移除辅助字段
      delete (goalWithTimeFields as any).defaultDate

      const newGoal = await dataService.createSubGoal(parentId, goalWithTimeFields)
      
      // 1. 更新全局目标列表：添加新子目标 + 同步更新父目标的 childrenIds
      setGoals(prev => {
        const updatedGoals = prev.map(goal => 
          goal.id === parentId 
            ? { ...goal, childrenIds: [...(goal.childrenIds || []), newGoal.id] }
            : goal
        )
        return [...updatedGoals, newGoal]
      })
      
      // 2. 根据horizon更新对应的目标列表，同样需要同步更新父目标
      switch (newGoal.horizon) {
        case 'days':
          setDayGoals(prev => {
            const updatedGoals = prev.map(goal => 
              goal.id === parentId 
                ? { ...goal, childrenIds: [...(goal.childrenIds || []), newGoal.id] }
                : goal
            )
            return [...updatedGoals, newGoal as DayGoal]
          })
          break
        case 'weeks':
          setWeekGoals(prev => {
            const updatedGoals = prev.map(goal => 
              goal.id === parentId 
                ? { ...goal, childrenIds: [...(goal.childrenIds || []), newGoal.id] }
                : goal
            )
            return [...updatedGoals, newGoal as WeekGoal]
          })
          break
        case 'months':
          setMonthGoals(prev => {
            const updatedGoals = prev.map(goal => 
              goal.id === parentId 
                ? { ...goal, childrenIds: [...(goal.childrenIds || []), newGoal.id] }
                : goal
            )
            return [...updatedGoals, newGoal as MonthGoal]
          })
          break
        case 'years':
          setYearGoals(prev => {
            const updatedGoals = prev.map(goal => 
              goal.id === parentId 
                ? { ...goal, childrenIds: [...(goal.childrenIds || []), newGoal.id] }
                : goal
            )
            return [...updatedGoals, newGoal as YearGoal]
          })
          break
      }
      return newGoal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sub goal')
      throw err
    }
  }

  const getChildGoals = async (parentId: string): Promise<Goal[]> => {
    try {
      return await dataService.getChildGoals(parentId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get child goals')
      throw err
    }
  }

  const getRootGoals = async (): Promise<Goal[]> => {
    try {
      return await dataService.getRootGoals()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get root goals')
      throw err
    }
  }

  const moveGoalToParent = async (goalId: string, newParentId?: string): Promise<void> => {
    try {
      await dataService.moveGoalToParent(goalId, newParentId)
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move goal')
      throw err
    }
  }

  // 收藏目标切换方法（性能优化版）
  const toggleGoalPin = async (goalId: string): Promise<void> => {
    try {
      // 获取当前目标
      const currentGoal = goals.find(t => t.id === goalId)
      if (!currentGoal) {
        throw new Error('Goal not found')
      }
      
      const newPinnedState = !currentGoal.isPinned
      
      // 更新数据库
      await dataService.updateGoal(goalId, {
        isPinned: newPinnedState
      })
      
      // 🟢 增量更新：只更新相关目标，避免全量刷新
      const updatedGoal = { ...currentGoal, isPinned: newPinnedState, updatedAt: new Date() }
      
      // 更新主目标列表
      setGoals(prev => prev.map(t => t.id === goalId ? updatedGoal : t))
      
      // 根据目标类型更新对应的分类目标列表
      switch (updatedGoal.horizon) {
        case 'days':
          setDayGoals(prev => prev.map(t => t.id === goalId ? updatedGoal as DayGoal : t))
          break
        case 'weeks':
          setWeekGoals(prev => prev.map(t => t.id === goalId ? updatedGoal as WeekGoal : t))
          break
        case 'months':
          setMonthGoals(prev => prev.map(t => t.id === goalId ? updatedGoal as MonthGoal : t))
          break
        case 'years':
          setYearGoals(prev => prev.map(t => t.id === goalId ? updatedGoal as YearGoal : t))
          break
      }
      
      // pinnedGoals 会通过 useMemo 自动重新计算
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle goal pin')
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

  const updateWorkspace = async (id: number, updates: Partial<Workspace>): Promise<void> => {
    try {
      await dataService.updateWorkspace(id, updates)
      setWorkspaces(prev => prev.map(w => w.id === id ? { ...w, ...updates } : w))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update workspace')
      throw err
    }
  }

  const deleteWorkspace = async (id: number): Promise<void> => {
    try {
      await dataService.deleteWorkspace(id)
      
      // 更新工作空间列表
      const updatedWorkspaces = workspaces.filter(w => w.id !== id)
      setWorkspaces(updatedWorkspaces)
      
      // 如果删除的是当前活跃工作空间，切换到第一个可用工作空间
      if (activeWorkspaceId === id && updatedWorkspaces.length > 0) {
        const newActiveWorkspace = updatedWorkspaces[0]
        setActiveWorkspaceId(newActiveWorkspace.id)
        // 更新 localStorage
        localStorage.setItem('activeWorkspaceId', String(newActiveWorkspace.id))
        // 只刷新目标数据，不需要重新初始化工作空间
        const goalsData = await dataService.getGoalsByWorkspace(newActiveWorkspace.id)
        setGoals(goalsData)
        setDayGoals(goalsData.filter(goal => goal.horizon === 'days') as DayGoal[])
        setWeekGoals(goalsData.filter(goal => goal.horizon === 'weeks') as WeekGoal[])
        setMonthGoals(goalsData.filter(goal => goal.horizon === 'months') as MonthGoal[])
        setYearGoals(goalsData.filter(goal => goal.horizon === 'years') as YearGoal[])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete workspace')
      throw err
    }
  }

  const switchWorkspace = async (workspaceId: number): Promise<void> => {
    try {
      // 先清空旧数据,避免短暂显示错误数据
      setGoals([])
      setDayGoals([])
      setWeekGoals([])
      setMonthGoals([])
      setYearGoals([])

      // 更新工作空间ID并保存
      setActiveWorkspaceId(workspaceId)
      localStorage.setItem('activeWorkspaceId', String(workspaceId))

      // 直接加载新工作空间数据,避免通过refreshData导致的竞态问题
      setLoading(true)
      const goalsData = await dataService.getGoalsByWorkspace(workspaceId)

      setGoals(goalsData)
      setDayGoals(goalsData.filter(goal => goal.horizon === 'days') as DayGoal[])
      setWeekGoals(goalsData.filter(goal => goal.horizon === 'weeks') as WeekGoal[])
      setMonthGoals(goalsData.filter(goal => goal.horizon === 'months') as MonthGoal[])
      setYearGoals(goalsData.filter(goal => goal.horizon === 'years') as YearGoal[])
      setLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to switch workspace')
      setLoading(false)
      throw err
    }
  }

  const getWorkspaceStats = async (workspaceId: number): Promise<WorkspaceStats> => {
    try {
      return await dataService.getWorkspaceStats(workspaceId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get workspace stats')
      throw err
    }
  }

  const value: DataContextType = {
    goals,
    dayGoals,
    weekGoals,
    monthGoals,
    yearGoals,
    pinnedGoals,
    pinnedItems,
    favoriteItems,
    workspaces,
    activeWorkspaceId,
    loading,
    error,
    refreshData,
    createGoal,
    createDayGoal,
    createWeekGoal,
    createMonthGoal,
    createYearGoal,
    updateGoal,
    deleteGoal,
    getGoalById,
    createSubGoal,
    getChildGoals,
    getRootGoals,
    moveGoalToParent,
    toggleGoalPin,
    pinItem,
    unpinItem,
    favoriteItem,
    unfavoriteItem,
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
