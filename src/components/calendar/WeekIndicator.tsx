import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'

interface WeekIndicatorProps {
  weekNumber: number
  year: number
  weekStartDate: Date
}

export const WeekIndicator: React.FC<WeekIndicatorProps> = ({
  weekNumber,
  year,
  weekStartDate
}) => {
  const { weekTasks } = useData()
  
  // 获取该周的任务数量
  const weekTaskInfo = useMemo(() => {
    // 计算周末日期
    const weekEndDate = new Date(weekStartDate)
    weekEndDate.setDate(weekStartDate.getDate() + 6)
    
    // 筛选该周的任务（仅顶级任务）
    const weekTaskList = weekTasks.filter(task => {
      if (task.parentId) return false
      
      // 检查任务是否在这周内
      if (task.plannedYear === year) {
        if (task.plannedWeek !== undefined) {
          // 如果任务有明确的周数设置
          return task.plannedWeek === weekNumber
        } else if (task.plannedMonth !== undefined && task.plannedDay !== undefined) {
          // 如果任务有具体日期，检查是否在这一周内
          const taskDate = new Date(task.plannedYear, task.plannedMonth - 1, task.plannedDay.getDate())
          return taskDate >= weekStartDate && taskDate <= weekEndDate
        }
      }
      
      return false
    })
    
    return {
      total: weekTaskList.length,
      completed: weekTaskList.filter(task => task.completed).length
    }
  }, [weekTasks, year, weekNumber, weekStartDate])

  return (
    <div className="week-indicator">
      <div className="week-info">
        <div className="week-label">W{weekNumber}</div>
        
        {weekTaskInfo.total > 0 && (
          <div className="week-task-summary">
            <div className="task-count">
              {weekTaskInfo.completed}/{weekTaskInfo.total}
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{
                  width: weekTaskInfo.total > 0 
                    ? `${(weekTaskInfo.completed / weekTaskInfo.total) * 100}%`
                    : '0%'
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}