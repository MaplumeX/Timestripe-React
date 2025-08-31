import React, { createContext, useContext, useEffect, useState } from 'react'
import { SortType } from '../utils/taskSorting'

export type DateDisplayMode = 'chinese' | 'english'

// 列排序状态类型 - 全局默认状态（用于HorizonsDashboard）
export type ColumnSortStates = {
  day: SortType
  week: SortType
  month: SortType
  year: SortType
}

// 容器级排序状态类型 - 每个容器独立的排序状态
export type ContainerSortStates = {
  [containerId: string]: SortType
}

interface SettingsContextType {
  dateDisplayMode: DateDisplayMode
  setDateDisplayMode: (mode: DateDisplayMode) => void
  
  // 全局列排序状态（用于HorizonsDashboard）
  columnSortStates: ColumnSortStates
  setColumnSortStates: (states: ColumnSortStates | ((prev: ColumnSortStates) => ColumnSortStates)) => void
  updateColumnSort: (column: keyof ColumnSortStates, sortType: SortType) => void
  
  // 容器级排序状态（用于单视图中的独立列）
  containerSortStates: ContainerSortStates
  setContainerSortStates: (states: ContainerSortStates | ((prev: ContainerSortStates) => ContainerSortStates)) => void
  updateContainerSort: (containerId: string, sortType: SortType) => void
  getContainerSort: (containerId: string, defaultSort?: SortType) => SortType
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
  const [columnSortStates, setColumnSortStatesState] = useState<ColumnSortStates>({
    day: 'createdAt',
    week: 'createdAt',
    month: 'createdAt',
    year: 'createdAt'
  })
  const [containerSortStates, setContainerSortStatesState] = useState<ContainerSortStates>({})

  // 从 localStorage 加载设置
  useEffect(() => {
    const savedMode = localStorage.getItem('dateDisplayMode') as DateDisplayMode
    if (savedMode === 'chinese' || savedMode === 'english') {
      setDateDisplayModeState(savedMode)
    }
    
    // 加载列排序状态
    const savedSortStates = localStorage.getItem('columnSortStates')
    if (savedSortStates) {
      try {
        const parsedStates = JSON.parse(savedSortStates) as ColumnSortStates
        // 验证数据完整性
        if (parsedStates.day && parsedStates.week && parsedStates.month && parsedStates.year) {
          setColumnSortStatesState(parsedStates)
        }
      } catch (error) {
        console.warn('Failed to parse column sort states from localStorage:', error)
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

  // 保存设置到 localStorage
  const setDateDisplayMode = (mode: DateDisplayMode) => {
    setDateDisplayModeState(mode)
    localStorage.setItem('dateDisplayMode', mode)
  }
  
  // 保存列排序状态到 localStorage
  const setColumnSortStates = (states: ColumnSortStates | ((prev: ColumnSortStates) => ColumnSortStates)) => {
    const newStates = typeof states === 'function' ? states(columnSortStates) : states
    setColumnSortStatesState(newStates)
    localStorage.setItem('columnSortStates', JSON.stringify(newStates))
  }
  
  // 更新单个列的排序状态
  const updateColumnSort = (column: keyof ColumnSortStates, sortType: SortType) => {
    setColumnSortStates(prev => ({
      ...prev,
      [column]: sortType
    }))
  }
  
  // 保存容器排序状态到 localStorage
  const setContainerSortStates = (states: ContainerSortStates | ((prev: ContainerSortStates) => ContainerSortStates)) => {
    const newStates = typeof states === 'function' ? states(containerSortStates) : states
    setContainerSortStatesState(newStates)
    localStorage.setItem('containerSortStates', JSON.stringify(newStates))
  }
  
  // 更新单个容器的排序状态
  const updateContainerSort = (containerId: string, sortType: SortType) => {
    setContainerSortStates(prev => ({
      ...prev,
      [containerId]: sortType
    }))
  }
  
  // 获取容器的排序状态（带默认值）
  const getContainerSort = (containerId: string, defaultSort: SortType = 'createdAt'): SortType => {
    return containerSortStates[containerId] || defaultSort
  }

  const value: SettingsContextType = {
    dateDisplayMode,
    setDateDisplayMode,
    columnSortStates,
    setColumnSortStates,
    updateColumnSort,
    containerSortStates,
    setContainerSortStates,
    updateContainerSort,
    getContainerSort
  }

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}
