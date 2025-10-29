/**
 * 上下文：SettingsContext
 * 职责：管理显示/主题/排序/同步与过滤等全局设置并持久化。
 * 架构要点：
 * - 排序体系：列（column）/视图（view）/容器（container）三级排序状态与更新入口。
 * - 主题：system/light/dark，监听系统主题变化以计算 currentTheme。
 * - 过滤：goalFilters 统一颜色/完成态过滤，过滤项与设置统一存入 localStorage。
 * - 持久化：所有设置键值化存储到 localStorage，初始化时回放。
 * 暴露 API：setDateDisplayMode、setThemeMode、updateColumnSort、updateViewSort、
 *           updateContainerSort、getContainerSort、setSyncEnabled、setGoalFilters 等。
 */
import React, { createContext, useContext, useEffect, useState } from 'react'
import { SortType, SortDirection } from '../utils/goalSorting'

export type GoalCompletionFilter = 'all' | 'completed' | 'pending'
export interface GoalFilters {
  colors: string[]
  completion: GoalCompletionFilter
}

export type DateDisplayMode = 'chinese' | 'english'
export type ThemeMode = 'light' | 'dark' | 'system'

export type ColumnSortStates = {
  day: { type: SortType; direction: SortDirection }
  week: { type: SortType; direction: SortDirection }
  month: { type: SortType; direction: SortDirection }
  year: { type: SortType; direction: SortDirection }
  monthGoals: { type: SortType; direction: SortDirection }
}

export type ViewSortStates = {
  daysView: {
    day0: { type: SortType; direction: SortDirection }
    day1: { type: SortType; direction: SortDirection }
    day2: { type: SortType; direction: SortDirection }
    day3: { type: SortType; direction: SortDirection }
    day4: { type: SortType; direction: SortDirection }
    weekContext: { type: SortType; direction: SortDirection }
  }
  weeksView: {
    week0: { type: SortType; direction: SortDirection }
    week1: { type: SortType; direction: SortDirection }
    week2: { type: SortType; direction: SortDirection }
    week3: { type: SortType; direction: SortDirection }
    week4: { type: SortType; direction: SortDirection }
    monthContext: { type: SortType; direction: SortDirection }
  }
  monthsView: {
    month0: { type: SortType; direction: SortDirection }
    month1: { type: SortType; direction: SortDirection }
    month2: { type: SortType; direction: SortDirection }
    month3: { type: SortType; direction: SortDirection }
    month4: { type: SortType; direction: SortDirection }
    yearContext: { type: SortType; direction: SortDirection }
  }
  yearsView: {
    year0: { type: SortType; direction: SortDirection }
    year1: { type: SortType; direction: SortDirection }
    year2: { type: SortType; direction: SortDirection }
    year3: { type: SortType; direction: SortDirection }
    year4: { type: SortType; direction: SortDirection }
  }
  calendarView: {
    yearGoals: { type: SortType; direction: SortDirection }
    monthGoals: { type: SortType; direction: SortDirection }
    dayDefault: { type: SortType; direction: SortDirection }
    weekDefault: { type: SortType; direction: SortDirection }
  }
}

export type ContainerSortStates = {
  [containerId: string]: { type: SortType; direction: SortDirection }
}

interface SettingsContextType {
  dateDisplayMode: DateDisplayMode
  setDateDisplayMode: (mode: DateDisplayMode) => void
  
  themeMode: ThemeMode
  setThemeMode: (mode: ThemeMode) => void
  currentTheme: 'light' | 'dark'
  
  columnSortStates: ColumnSortStates
  setColumnSortStates: (states: ColumnSortStates | ((prev: ColumnSortStates) => ColumnSortStates)) => void
  updateColumnSort: (column: keyof ColumnSortStates, sortType: SortType, direction: SortDirection) => void
  
  viewSortStates: ViewSortStates
  setViewSortStates: (states: ViewSortStates | ((prev: ViewSortStates) => ViewSortStates)) => void
  updateViewSort: (viewName: keyof ViewSortStates, columnName: string, sortType: SortType, direction: SortDirection) => void
  
  containerSortStates: ContainerSortStates
  setContainerSortStates: (states: ContainerSortStates | ((prev: ContainerSortStates) => ContainerSortStates)) => void
  updateContainerSort: (containerId: string, sortType: SortType, direction: SortDirection) => void
  getContainerSort: (containerId: string, defaultSort?: { type: SortType; direction: SortDirection }) => { type: SortType; direction: SortDirection }
  
  syncEnabled: boolean
  setSyncEnabled: (enabled: boolean) => void
  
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
    monthGoals: { type: 'createdAt', direction: 'asc' }
  })
  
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

  const [goalFiltersState, setGoalFiltersState] = useState<GoalFilters>(() => {
    try {
      const saved = localStorage.getItem('goalFilters')
      if (saved) {
        const parsed = JSON.parse(saved) as GoalFilters
        return {
          colors: Array.isArray(parsed.colors) ? parsed.colors.filter(c => c !== 'hex') : [],
          completion: parsed.completion === 'completed' || parsed.completion === 'pending' ? parsed.completion : 'all'
        }
      }
    } catch {}
    return { colors: [], completion: 'all' }
  })
  
  const getSystemTheme = (): 'light' | 'dark' => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  }
  
  const calculateCurrentTheme = (mode: ThemeMode): 'light' | 'dark' => {
    if (mode === 'system') {
      return getSystemTheme()
    }
    return mode
  }
  
  useEffect(() => {
    const savedMode = localStorage.getItem('dateDisplayMode') as DateDisplayMode
    if (savedMode === 'chinese' || savedMode === 'english') {
      setDateDisplayModeState(savedMode)
    }
    
    const savedThemeMode = localStorage.getItem('themeMode') as ThemeMode
    if (savedThemeMode === 'light' || savedThemeMode === 'dark' || savedThemeMode === 'system') {
      setThemeModeState(savedThemeMode)
      setCurrentTheme(calculateCurrentTheme(savedThemeMode))
    } else {
      setCurrentTheme(getSystemTheme())
    }
    
    const savedSortStates = localStorage.getItem('columnSortStates')
    if (savedSortStates) {
      try {
        const parsedStates = JSON.parse(savedSortStates) as ColumnSortStates
        setColumnSortStatesState(parsedStates)
      } catch (error) {
        console.warn('Failed to parse column sort states from localStorage:', error)
      }
    }
    
    const savedViewSortStates = localStorage.getItem('viewSortStates')
    if (savedViewSortStates) {
      try {
        const parsedViewStates = JSON.parse(savedViewSortStates) as ViewSortStates
        setViewSortStatesState(parsedViewStates)
      } catch (error) {
        console.warn('Failed to parse view sort states from localStorage:', error)
      }
    }
    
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
  
  useEffect(() => {
    setCurrentTheme(calculateCurrentTheme(themeMode))
  }, [themeMode])
  
  const setDateDisplayMode = (mode: DateDisplayMode) => {
    setDateDisplayModeState(mode)
    localStorage.setItem('dateDisplayMode', mode)
  }
  
  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode)
    localStorage.setItem('themeMode', mode)
  }
  
  const setColumnSortStates = (states: ColumnSortStates | ((prev: ColumnSortStates) => ColumnSortStates)) => {
    const newStates = typeof states === 'function' ? states(columnSortStates) : states
    setColumnSortStatesState(newStates)
    localStorage.setItem('columnSortStates', JSON.stringify(newStates))
  }
  
  const updateColumnSort = (column: keyof ColumnSortStates, sortType: SortType, direction: SortDirection) => {
    setColumnSortStates(prev => ({
      ...prev,
      [column]: { type: sortType, direction }
    }))
  }
  
  const setViewSortStates = (states: ViewSortStates | ((prev: ViewSortStates) => ViewSortStates)) => {
    const newStates = typeof states === 'function' ? states(viewSortStates) : states
    setViewSortStatesState(newStates)
    localStorage.setItem('viewSortStates', JSON.stringify(newStates))
  }
  
  const updateViewSort = (viewName: keyof ViewSortStates, columnName: string, sortType: SortType, direction: SortDirection) => {
    setViewSortStates(prev => ({
      ...prev,
      [viewName]: {
        ...prev[viewName],
        [columnName]: { type: sortType, direction }
      }
    }))
  }
  
  const setContainerSortStates = (states: ContainerSortStates | ((prev: ContainerSortStates) => ContainerSortStates)) => {
    const newStates = typeof states === 'function' ? states(containerSortStates) : states
    setContainerSortStatesState(newStates)
    localStorage.setItem('containerSortStates', JSON.stringify(newStates))
  }

  const setSyncEnabled = (enabled: boolean) => {
    setSyncEnabledState(enabled)
    localStorage.setItem('syncEnabled', String(enabled))
  }
  
  const updateContainerSort = (containerId: string, sortType: SortType, direction: SortDirection) => {
    setContainerSortStates(prev => ({
      ...prev,
      [containerId]: { type: sortType, direction }
    }))
  }
  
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
    viewSortStates,
    setViewSortStates,
    updateViewSort,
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
