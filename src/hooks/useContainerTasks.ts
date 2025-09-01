import { useMemo, useCallback } from 'react'
import { useData } from '../contexts/DataContext'
import { useSettings } from '../contexts/SettingsContext'
import { Task } from '../types'
import { matchesTimeContext, getWeekNumber } from '../utils/taskTimeUtils'
import { sortTasksByField, SortType } from '../utils/taskSorting'
import { TimeUnit } from './useTimeNavigation'

export interface TimeSlice {
  id: string
  containerId: string
  date: Date
  label: string
  tasks: Task[]
  sortType: SortType
  isCurrentTime?: boolean
}

export interface ContainerTasksConfig {
  timeUnit: TimeUnit
  currentDate: Date
  timeSlices: number // 显示的时间片数量
  includeContextColumn?: boolean // 是否包含上下文列（如DaysView中的Week列）
  viewType?: string // 用于日志标识
}

export interface ContainerTasksResult {
  timeSlices: TimeSlice[]
  containerTasks: Record<string, Task[]>
  contextColumn?: TimeSlice
  handleSortChange: (containerId: string, sortType: SortType) => Promise<void>
}

/**
 * 通用容器任务管理Hook
 * 
 * 统一处理所有时间视图的任务数据管理，包括：
 * - 时间片计算和容器ID生成
 * - 任务过滤和排序
 * - 上下文列管理（如DaysView中的Week列）
 * - 排序状态管理
 * 
 * @param config 容器任务配置
 * @returns 容器任务相关的数据和方法
 */
export const useContainerTasks = (config: ContainerTasksConfig): ContainerTasksResult => {
  const { 
    timeUnit, 
    currentDate, 
    timeSlices, 
    includeContextColumn = false,
    viewType = 'View' 
  } = config
  
  const { 
    dayTasks: allDayTasks, 
    weekTasks: allWeekTasks, 
    monthTasks: allMonthTasks, 
    yearTasks: allYearTasks,
    updateTask,
    refreshData 
  } = useData()
  
  const { getContainerSort, updateContainerSort } = useSettings()

  // 获取对应时间单位的任务数据
  const getTasksForTimeUnit = (unit: TimeUnit): Task[] => {
    switch (unit) {
      case 'day': return allDayTasks
      case 'week': return allWeekTasks
      case 'month': return allMonthTasks
      case 'year': return allYearTasks
      default: return []
    }
  }

  // 生成时间片数据
  const generateTimeSlices = useCallback((unit: TimeUnit, refDate: Date, count: number): TimeSlice[] => {
    const slices: TimeSlice[] = []
    const startOffset = Math.floor(count / 2) - (count % 2 === 0 ? 1 : 0) // 居中显示当前时间
    
    for (let i = 0; i < count; i++) {
      const offset = i - startOffset
      const sliceDate = new Date(refDate)
      let containerId: string
      let label: string
      let isCurrentTime = false
      
      switch (unit) {
        case 'day': {
          sliceDate.setDate(refDate.getDate() + offset)
          const dateStr = sliceDate.toISOString().split('T')[0]
          containerId = `day-${dateStr}`
          label = sliceDate.toLocaleDateString('zh-CN', { 
            month: 'short', 
            day: 'numeric',
            weekday: 'short'
          })
          const today = new Date()
          isCurrentTime = sliceDate.toDateString() === today.toDateString()
          break
        }
        case 'week': {
          // 计算周数
          const targetYear = refDate.getFullYear()
          const currentWeekNum = getWeekNumber(refDate)
          let weekNumber = currentWeekNum + offset
          let year = targetYear
          
          // 处理跨年
          if (weekNumber < 1) {
            year = targetYear - 1
            weekNumber = 52 + weekNumber
          } else if (weekNumber > 52) {
            year = targetYear + 1
            weekNumber = weekNumber - 52
          }
          
          // 计算该周的开始日期
          const firstDayOfYear = new Date(year, 0, 1)
          const firstDayOfWeek = firstDayOfYear.getDay()
          const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
          const firstMonday = new Date(firstDayOfYear)
          firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
          sliceDate.setTime(firstMonday.getTime())
          sliceDate.setDate(firstMonday.getDate() + (weekNumber - 1) * 7)
          
          containerId = `week-${year}-${weekNumber}`
          label = `W${weekNumber}, ${year}`
          
          // 检查当前周
          const today = new Date()
          const todayWeekNum = getWeekNumber(today)
          isCurrentTime = year === today.getFullYear() && weekNumber === todayWeekNum
          break
        }
        case 'month': {
          sliceDate.setMonth(refDate.getMonth() + offset, 1)
          const month = sliceDate.getMonth() + 1
          const year = sliceDate.getFullYear()
          containerId = `month-${year}-${month}`
          label = sliceDate.toLocaleDateString('zh-CN', { 
            year: 'numeric', 
            month: 'short'
          })
          
          const today = new Date()
          isCurrentTime = year === today.getFullYear() && month === today.getMonth() + 1
          break
        }
        case 'year': {
          const year = refDate.getFullYear() + offset
          sliceDate.setFullYear(year, 0, 1)
          containerId = `year-${year}`
          label = year.toString()
          
          const today = new Date()
          isCurrentTime = year === today.getFullYear()
          break
        }
      }
      
      slices.push({
        id: `${unit}-${i}`,
        containerId,
        date: new Date(sliceDate),
        label,
        tasks: [], // 将在下面填充
        sortType: getContainerSort(containerId),
        isCurrentTime
      })
    }
    
    return slices
  }, [getContainerSort])

  // 生成主时间片
  const mainTimeSlices = useMemo(() => {
    return generateTimeSlices(timeUnit, currentDate, timeSlices)
  }, [timeUnit, currentDate, timeSlices, generateTimeSlices])

  // 生成上下文列（如DaysView中的Week列）
  const contextColumn = useMemo((): TimeSlice | undefined => {
    if (!includeContextColumn) return undefined
    
    let contextUnit: TimeUnit
    let contextDate = currentDate
    
    switch (timeUnit) {
      case 'day':
        contextUnit = 'week'
        // 使用中间时间片作为参考
        if (mainTimeSlices.length > 1) {
          contextDate = mainTimeSlices[1].date
        }
        break
      case 'week':
        contextUnit = 'month'
        if (mainTimeSlices.length > 1) {
          contextDate = mainTimeSlices[1].date
        }
        break
      case 'month':
        contextUnit = 'year'
        if (mainTimeSlices.length > 1) {
          contextDate = mainTimeSlices[1].date
        }
        break
      default:
        return undefined
    }
    
    const contextSlices = generateTimeSlices(contextUnit, contextDate, 1)
    return contextSlices[0]
  }, [timeUnit, currentDate, includeContextColumn, mainTimeSlices, generateTimeSlices])

  // 填充任务数据
  const populateTasksForSlices = useCallback((slices: TimeSlice[]): TimeSlice[] => {
    return slices.map(slice => {
      const tasksForTimeUnit = getTasksForTimeUnit(timeUnit)
      
      const filteredTasks = tasksForTimeUnit.filter(task => 
        !task.parentId && matchesTimeContext(task, slice.date, timeUnit)
      )
      
      const sortedTasks = sortTasksByField(filteredTasks, slice.sortType, 'asc')
      
      return {
        ...slice,
        tasks: sortedTasks
      }
    })
  }, [timeUnit])

  // 填充上下文列任务
  const populateContextTasks = useCallback((contextSlice: TimeSlice): TimeSlice => {
    const contextUnit = contextSlice.containerId.split('-')[0] as TimeUnit
    const tasksForTimeUnit = getTasksForTimeUnit(contextUnit)
    
    const filteredTasks = tasksForTimeUnit.filter(task => 
      !task.parentId && matchesTimeContext(task, contextSlice.date, contextUnit)
    )
    
    const sortedTasks = sortTasksByField(filteredTasks, contextSlice.sortType, 'asc')
    
    return {
      ...contextSlice,
      tasks: sortedTasks
    }
  }, [])

  // 最终的时间片数据
  const finalTimeSlices = useMemo(() => {
    return populateTasksForSlices(mainTimeSlices)
  }, [mainTimeSlices, populateTasksForSlices])

  // 最终的上下文列数据
  const finalContextColumn = useMemo(() => {
    return contextColumn ? populateContextTasks(contextColumn) : undefined
  }, [contextColumn, populateContextTasks])

  // 容器任务映射
  const containerTasks = useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    finalTimeSlices.forEach(slice => {
      tasks[slice.containerId] = slice.tasks
    })
    
    if (finalContextColumn) {
      tasks[finalContextColumn.containerId] = finalContextColumn.tasks
    }
    
    console.log(`${viewType} container tasks:`, tasks)
    return tasks
  }, [finalTimeSlices, finalContextColumn, viewType])

  // 排序状态变更处理函数
  const handleSortChange = useCallback(async (containerId: string, sortType: SortType) => {
    // 特殊处理自定义排序：先为当前顺序设置customOrder，保持视觉顺序不变
    if (sortType === 'custom') {
      const targetTasks = containerTasks[containerId] || []
      
      if (targetTasks.length > 0) {
        console.log(`${viewType}切换到自定义排序，为容器${containerId}的${targetTasks.length}个任务设置customOrder`)
        
        try {
          // 为当前显示顺序的任务批量设置customOrder
          const updatePromises = targetTasks.map((task, index) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`${viewType} 容器${containerId}自定义排序字段设置完成`)
          
          // 刷新数据以反映customOrder的更改
          await refreshData()
        } catch (error) {
          console.error(`${viewType}设置自定义排序失败:`, error)
          return // 失败时不切换排序状态
        }
      }
    }
    
    // 更新排序状态
    updateContainerSort(containerId, sortType)
  }, [containerTasks, updateTask, refreshData, updateContainerSort, viewType])

  return {
    timeSlices: finalTimeSlices,
    containerTasks,
    contextColumn: finalContextColumn,
    handleSortChange
  }
}