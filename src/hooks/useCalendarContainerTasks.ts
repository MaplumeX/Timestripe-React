import { useMemo } from 'react'
import { useData } from '../contexts/DataContext'
import { Task, SortType, SortDirection } from '../types'
import { sortTasksByField } from '../utils/taskSorting'
import { useCalendarTasks } from './useCalendarTasks'
import { matchesTimeContext } from '../utils/taskTimeUtils'

interface SortState {
  type: SortType
  direction: SortDirection
}

interface UseCalendarContainerTasksParams {
  year: number
  month: number
  selectedDate: Date
  // 排序状态 - 简化为单一状态源
  sortStates: Record<string, SortState>
}

interface UseCalendarContainerTasksReturn {
  // 统一的容器任务数据
  containerTasks: Record<string, Task[]>
  
  // 容器ID配置
  containerIds: {
    year: string
    month: string
    [key: string]: string  // 日历网格的动态容器ID
  }
  
  // 加载状态
  isLoading: boolean
  error: string | null
}

/**
 * Calendar专用容器任务管理Hook - 基于Horizons架构
 * 
 * 设计目标：
 * - 基于useContainerTasks的核心逻辑，适配Calendar特有需求
 * - 统一管理年度目标、月度目标和日历网格任务
 * - 简化状态管理，移除双重状态复杂性
 * - 提供标准化的容器任务接口
 * 
 * 架构改进：
 * - 单一Hook替代CalendarDataProvider的复杂逻辑
 * - 复用Horizons的数据处理模式
 * - 标准化容器ID生成和管理
 * - 统一排序状态应用
 */
export const useCalendarContainerTasks = ({
  year,
  month,
  selectedDate,
  sortStates
}: UseCalendarContainerTasksParams): UseCalendarContainerTasksReturn => {
  
  const { yearTasks, monthTasks, dayTasks, weekTasks } = useData()
  
  // 生成容器IDs - 内联简化的ID生成逻辑
  const containerIds = useMemo(() => ({
    year: `calendar-year-${year}`,
    month: `calendar-month-${year}-${month + 1}` // month是0-based，转换为1-based
  }), [year, month])
  
  // 获取日历网格的任务数据 - 复用现有Hook
  const { containerTasks: calendarGridTasks } = useCalendarTasks({
    year,
    month, 
    dayTasks,
    weekTasks
  })
  
  // 统一处理所有容器任务 - 简化后的逻辑
  const containerTasks = useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    // 1. 年度目标任务处理
    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, new Date(year, 0, 1), 'year')
    )
    const yearSortState = sortStates[containerIds.year] || { type: 'createdAt', direction: 'asc' }
    tasks[containerIds.year] = sortTasksByField(
      yearTasksFiltered, 
      yearSortState.type, 
      yearSortState.direction
    )
    
    // 2. 月度目标任务处理  
    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, new Date(year, month, 1), 'month')
    )
    const monthSortState = sortStates[containerIds.month] || { type: 'createdAt', direction: 'asc' }
    tasks[containerIds.month] = sortTasksByField(
      monthTasksFiltered, 
      monthSortState.type, 
      monthSortState.direction
    )
    
    // 3. 日历网格任务处理 - 应用排序状态
    Object.keys(calendarGridTasks).forEach(containerId => {
      const gridTasks = calendarGridTasks[containerId] || []
      const gridSortState = sortStates[containerId] || { type: 'createdAt', direction: 'asc' }
      
      tasks[containerId] = sortTasksByField(
        gridTasks,
        gridSortState.type,
        gridSortState.direction
      )
    })
    
    return tasks
  }, [
    yearTasks, 
    monthTasks, 
    year, 
    month, 
    containerIds, 
    sortStates, 
    calendarGridTasks
  ])
  
  return {
    containerTasks,
    containerIds: {
      year: containerIds.year,
      month: containerIds.month,
      ...Object.keys(calendarGridTasks).reduce((acc, key) => {
        acc[key] = key
        return acc
      }, {} as Record<string, string>)
    },
    isLoading: false, // TODO: 实际加载状态管理
    error: null // TODO: 实际错误状态管理
  }
}