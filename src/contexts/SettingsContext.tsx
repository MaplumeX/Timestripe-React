import React, { createContext, useContext, useEffect, useState } from 'react'
import { SortType, SortDirection } from '../utils/goalSorting'

// 目标筛选：完成状态 + 背景颜色（tone/none）
export type GoalCompletionFilter = 'all' | 'completed' | 'pending'
export interface GoalFilters {
  // 颜色筛选：空数组表示不过滤；可选值：tone id（'red' | 'purple' | 'green' | 'orange' | 'yellow' | 'blue'）、'none'（未设置颜色）
  colors: string[]
  completion: GoalCompletionFilter
}

export type DateDisplayMode = 'chinese' | 'english'
export type ThemeMode = 'light' | 'dark' | 'system'

// 列排序状态类型 - 全局默认状态（用于HorizonsDashboard和Calendar）
export type ColumnSortStates = {
  day: { type: SortType; direction: SortDirection }
  week: { type: SortType; direction: SortDirection }
  month: { type: SortType; direction: SortDirection }
  year: { type: SortType; direction: SortDirection }
  monthGoals: { type: SortType; direction: SortDirection }  // Calendar MonthlyGoalsPanel
}

// 视图级排序状态类型 - 按照HorizonsDashboard模式重构
export type ViewSortStates = {
  // DaysView: 5个日列 + 1个周上下文列
  daysView: {
    day0: { type: SortType; direction: SortDirection }  // 前2天
    day1: { type: SortType; direction: SortDirection }  // 前1天
    day2: { type: SortType; direction: SortDirection }  // 今天/中心
    day3: { type: SortType; direction: SortDirection }  // 后1天
    day4: { type: SortType; direction: SortDirection }  // 后2天
    weekContext: { type: SortType; direction: SortDirection }  // 周上下文
  }
  // WeeksView: 5个周列 + 1个月上下文列
  weeksView: {
    week0: { type: SortType; direction: SortDirection }
    week1: { type: SortType; direction: SortDirection }
    week2: { type: SortType; direction: SortDirection }  // 中心周
    week3: { type: SortType; direction: SortDirection }
    week4: { type: SortType; direction: SortDirection }
    monthContext: { type: SortType; direction: SortDirection }
  }
  // MonthsView: 5个月列 + 1个年上下文列
  monthsView: {
    month0: { type: SortType; direction: SortDirection }
    month1: { type: SortType; direction: SortDirection }
    month2: { type: SortType; direction: SortDirection }  // 中心月
    month3: { type: SortType; direction: SortDirection }
    month4: { type: SortType; direction: SortDirection }
    yearContext: { type: SortType; direction: SortDirection }
  }
  // YearsView: 5个年列（暂时预留）
  yearsView: {
    year0: { type: SortType; direction: SortDirection }
    year1: { type: SortType; direction: SortDirection }
    year2: { type: SortType; direction: SortDirection }  // 中心年
    year3: { type: SortType; direction: SortDirection }
    year4: { type: SortType; direction: SortDirection }
  }
  // CalendarView: 固定目标容器 + 动态日期容器映射
  calendarView: {
    // 固定容器 - 使用标准化键名
    yearGoals: { type: SortType; direction: SortDirection }     // 年度目标面板
    monthGoals: { type: SortType; direction: SortDirection }    // 月度目标面板
    
    // 动态容器的默认排序状态 - 新创建的日期/周容器将使用这些默认值
    dayDefault: { type: SortType; direction: SortDirection }     // 新日期容器的默认排序
    weekDefault: { type: SortType; direction: SortDirection }    // 新周容器的默认排序
  }
}

// 容器级排序状态类型 - 保持向后兼容
export type ContainerSortStates = {
  [containerId: string]: { type: SortType; direction: SortDirection }
}

interface SettingsContextType {
  dateDisplayMode: DateDisplayMode
  setDateDisplayMode: (mode: DateDisplayMode) => void
  
  // 主题模式
  themeMode: ThemeMode
  setThemeMode: (mode: ThemeMode) => void
  currentTheme: 'light' | 'dark' // 计算后的实际主题
  
  // 全局列排序状态（用于HorizonsDashboard）
  columnSortStates: ColumnSortStates
  setColumnSortStates: (states: ColumnSortStates | ((prev: ColumnSortStates) => ColumnSortStates)) => void
  updateColumnSort: (column: keyof ColumnSortStates, sortType: SortType, direction: SortDirection) => void
  
  // 视图级排序状态（新增，用于Views）
  viewSortStates: ViewSortStates
  setViewSortStates: (states: ViewSortStates | ((prev: ViewSortStates) => ViewSortStates)) => void
  updateViewSort: (viewName: keyof ViewSortStates, columnName: string, sortType: SortType, direction: SortDirection) => void
  
  // 容器级排序状态（保持向后兼容，逐步迁移）
  containerSortStates: ContainerSortStates
  setContainerSortStates: (states: ContainerSortStates | ((prev: ContainerSortStates) => ContainerSortStates)) => void
  updateContainerSort: (containerId: string, sortType: SortType, direction: SortDirection) => void
  getContainerSort: (containerId: string, defaultSort?: { type: SortType; direction: SortDirection }) => { type: SortType; direction: SortDirection }

  // 云同步设置
  syncEnabled: boolean
  setSyncEnabled: (enabled: boolean) => void

  // 目标筛选设置（Calendar/Horizons 共用）
  goalFilters: GoalFilters
  setGoalFilters: (filters: GoalFilters | ((prev: GoalFilters) => GoalFilters)) => void
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export const useSettings = () => {
  const context = useContext(SettingsContext)
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider')
  }
  return context
}

interface SettingsProviderProps {
  children: React.ReactNode
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({ children }) => {
  const [dateDisplayMode, setDateDisplayModeState] = useState<DateDisplayMode>('chinese')
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system')
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>('light')
  const [columnSortStates, setColumnSortStatesState] = useState<ColumnSortStates>({
    day: { type: 'createdAt', direction: 'asc' },
    week: { type: 'createdAt', direction: 'asc' },
    month: { type: 'createdAt', direction: 'asc' },
    year: { type: 'createdAt', direction: 'asc' },
    monthGoals: { type: 'createdAt', direction: 'asc' }  // Calendar MonthlyGoalsPanel 默认排序
  })
  
  // 新增：视图级排序状态初始化
  const [viewSortStates, setViewSortStatesState] = useState<ViewSortStates>({
    daysView: {
      day0: { type: 'createdAt', direction: 'asc' },
      day1: { type: 'createdAt', direction: 'asc' },
      day2: { type: 'createdAt', direction: 'asc' },
      day3: { type: 'createdAt', direction: 'asc' },
      day4: { type: 'createdAt', direction: 'asc' },
      weekContext: { type: 'createdAt', direction: 'asc' }
    },
    weeksView: {
      week0: { type: 'createdAt', direction: 'asc' },
      week1: { type: 'createdAt', direction: 'asc' },
      week2: { type: 'createdAt', direction: 'asc' },
      week3: { type: 'createdAt', direction: 'asc' },
      week4: { type: 'createdAt', direction: 'asc' },
      monthContext: { type: 'createdAt', direction: 'asc' }
    },
    monthsView: {
      month0: { type: 'createdAt', direction: 'asc' },
      month1: { type: 'createdAt', direction: 'asc' },
      month2: { type: 'createdAt', direction: 'asc' },
      month3: { type: 'createdAt', direction: 'asc' },
      month4: { type: 'createdAt', direction: 'asc' },
      yearContext: { type: 'createdAt', direction: 'asc' }
    },
    yearsView: {
      year0: { type: 'createdAt', direction: 'asc' },
      year1: { type: 'createdAt', direction: 'asc' },
      year2: { type: 'createdAt', direction: 'asc' },
      year3: { type: 'createdAt', direction: 'asc' },
      year4: { type: 'createdAt', direction: 'asc' }
    },
    // 新增：Calendar视图的排序状态初始化
    calendarView: {
      yearGoals: { type: 'createdAt', direction: 'asc' },
      monthGoals: { type: 'createdAt', direction: 'asc' },
      dayDefault: { type: 'createdAt', direction: 'asc' },
      weekDefault: { type: 'createdAt', direction: 'asc' }
    }
  })
  
  const [containerSortStates, setContainerSortStatesState] = useState<ContainerSortStates>({})
  const [syncEnabledState, setSyncEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('syncEnabled')
    if (saved === 'true') return true
    if (saved === 'false') return false
    const envDefault = (import.meta as any).env?.VITE_SYNC_ENABLED
    return envDefault ? String(envDefault) === 'true' : false
  })

  // 全局目标筛选设置（默认：不过滤）
  const [goalFiltersState, setGoalFiltersState] = useState<GoalFilters>(() => {
    try {
      const saved = localStorage.getItem('goalFilters')
      if (saved) {
        const parsed = JSON.parse(saved) as GoalFilters
        // 迁移：移除已废弃的 'hex' 类别，保持兼容
        return {
          colors: Array.isArray(parsed.colors) ? parsed.colors.filter(c => c !== 'hex') : [],
          completion: parsed.completion === 'completed' || parsed.completion === 'pending' ? parsed.completion : 'all'
        }
      }
    } catch {}
    return { colors: [], completion: 'all' }
  })

  // 系统主题检测
  const getSystemTheme = (): 'light' | 'dark' => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  }

  // 计算当前主题
  const calculateCurrentTheme = (mode: ThemeMode): 'light' | 'dark' => {
    if (mode === 'system') {
      return getSystemTheme()
    }
    return mode
  }

  // 从 localStorage 加载设置
  useEffect(() => {
    const savedMode = localStorage.getItem('dateDisplayMode') as DateDisplayMode
    if (savedMode === 'chinese' || savedMode === 'english') {
      setDateDisplayModeState(savedMode)
    }
    
    // 加载主题模式
    const savedThemeMode = localStorage.getItem('themeMode') as ThemeMode
    if (savedThemeMode === 'light' || savedThemeMode === 'dark' || savedThemeMode === 'system') {
      setThemeModeState(savedThemeMode)
      setCurrentTheme(calculateCurrentTheme(savedThemeMode))
    } else {
      // 默认跟随系统
      setCurrentTheme(getSystemTheme())
    }
    
    // 加载列排序状态
    const savedSortStates = localStorage.getItem('columnSortStates')
    if (savedSortStates) {
      try {
        const parsedStates = JSON.parse(savedSortStates) as ColumnSortStates
        setColumnSortStatesState(parsedStates)
      } catch (error) {
        console.warn('Failed to parse column sort states from localStorage:', error)
      }
    }

    // 加载视图级排序状态
    const savedViewSortStates = localStorage.getItem('viewSortStates')
    if (savedViewSortStates) {
      try {
        const parsedViewStates = JSON.parse(savedViewSortStates) as ViewSortStates
        setViewSortStatesState(parsedViewStates)
      } catch (error) {
        console.warn('Failed to parse view sort states from localStorage:', error)
      }
    }
    
    // 加载容器排序状态
    const savedContainerSortStates = localStorage.getItem('containerSortStates')
    if (savedContainerSortStates) {
      try {
        const parsedContainerStates = JSON.parse(savedContainerSortStates) as ContainerSortStates
        setContainerSortStatesState(parsedContainerStates)
      } catch (error) {
        console.warn('Failed to parse container sort states from localStorage:', error)
      }
    }
  }, [])

  // 监听系统主题变化
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    
    const handleSystemThemeChange = () => {
      if (themeMode === 'system') {
        setCurrentTheme(getSystemTheme())
      }
    }

    mediaQuery.addEventListener('change', handleSystemThemeChange)
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange)
  }, [themeMode])

  // 主题模式变化时更新当前主题
  useEffect(() => {
    setCurrentTheme(calculateCurrentTheme(themeMode))
  }, [themeMode])

  // 保存设置到 localStorage
  const setDateDisplayMode = (mode: DateDisplayMode) => {
    setDateDisplayModeState(mode)
    localStorage.setItem('dateDisplayMode', mode)
  }
  
  // 保存主题模式到 localStorage
  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode)
    localStorage.setItem('themeMode', mode)
  }
  
  // 保存列排序状态到 localStorage
  const setColumnSortStates = (states: ColumnSortStates | ((prev: ColumnSortStates) => ColumnSortStates)) => {
    const newStates = typeof states === 'function' ? states(columnSortStates) : states
    setColumnSortStatesState(newStates)
    localStorage.setItem('columnSortStates', JSON.stringify(newStates))
  }
  
  // 更新单个列的排序状态
  const updateColumnSort = (column: keyof ColumnSortStates, sortType: SortType, direction: SortDirection) => {
    setColumnSortStates(prev => ({
      ...prev,
      [column]: { type: sortType, direction }
    }))
  }
  
  // 新增：保存视图级排序状态到 localStorage
  const setViewSortStates = (states: ViewSortStates | ((prev: ViewSortStates) => ViewSortStates)) => {
    const newStates = typeof states === 'function' ? states(viewSortStates) : states
    setViewSortStatesState(newStates)
    localStorage.setItem('viewSortStates', JSON.stringify(newStates))
  }
  
  // 新增：更新视图中单个列的排序状态
  const updateViewSort = (viewName: keyof ViewSortStates, columnName: string, sortType: SortType, direction: SortDirection) => {
    setViewSortStates(prev => ({
      ...prev,
      [viewName]: {
        ...prev[viewName],
        [columnName]: { type: sortType, direction }
      }
    }))
  }
  
  // 保存容器排序状态到 localStorage
  const setContainerSortStates = (states: ContainerSortStates | ((prev: ContainerSortStates) => ContainerSortStates)) => {
    const newStates = typeof states === 'function' ? states(containerSortStates) : states
    setContainerSortStatesState(newStates)
    localStorage.setItem('containerSortStates', JSON.stringify(newStates))
  }

  const setSyncEnabled = (enabled: boolean) => {
    setSyncEnabledState(enabled)
    localStorage.setItem('syncEnabled', String(enabled))
  }
  
  // 更新单个容器的排序状态
  const updateContainerSort = (containerId: string, sortType: SortType, direction: SortDirection) => {
    setContainerSortStates(prev => ({
      ...prev,
      [containerId]: { type: sortType, direction }
    }))
  }
  
  // 获取容器的排序状态（带默认值）
  const getContainerSort = (containerId: string, defaultSort: { type: SortType; direction: SortDirection } = { type: 'createdAt', direction: 'asc' }): { type: SortType; direction: SortDirection } => {
    return containerSortStates[containerId] || defaultSort
  }

  const value: SettingsContextType = {
    dateDisplayMode,
    setDateDisplayMode,
    themeMode,
    setThemeMode,
    currentTheme,
    columnSortStates,
    setColumnSortStates,
    updateColumnSort,
    // 新增：视图级排序状态
    viewSortStates,
    setViewSortStates,
    updateViewSort,
    // 保持向后兼容：容器级排序状态
    containerSortStates,
    setContainerSortStates,
    updateContainerSort,
    getContainerSort
    ,
    syncEnabled: syncEnabledState,
    setSyncEnabled,
    goalFilters: goalFiltersState,
    setGoalFilters: (filters) => {
      const nextRaw = typeof filters === 'function' ? (filters as (prev: GoalFilters) => GoalFilters)(goalFiltersState) : filters
      // 统一在写入前剔除已废弃的 'hex'
      const next: GoalFilters = {
        colors: Array.isArray(nextRaw.colors) ? nextRaw.colors.filter(c => c !== 'hex') : [],
        completion: nextRaw.completion
      }
      setGoalFiltersState(next)
      try { localStorage.setItem('goalFilters', JSON.stringify(next)) } catch {}
    }
  }

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}
