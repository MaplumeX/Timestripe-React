import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

interface DayCellProps {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  onClick: () => void
}

export const DayCell: React.FC<DayCellProps> = ({
  date,
  isCurrentMonth,
  isToday,
  isSelected,
  onClick
}) => {
  const { dayTasks, updateTask } = useData()
  
  // 获取当天的任务（仅顶级任务）
  const dayTaskList = useMemo(() => {
    return dayTasks.filter(task => 
      !task.parentId &&
      matchesTimeContext(task, date, 'day')
    )
  }, [dayTasks, date])

  const handleTaskToggle = async (taskId: string, completed: boolean) => {
    try {
      await updateTask(taskId, { completed })
    } catch (error) {
      console.error('Failed to update task:', error)
    }
  }

  const cellClassName = [
    'day-cell',
    isCurrentMonth ? 'current-month' : 'other-month',
    isToday ? 'today' : '',
    isSelected ? 'selected' : '',
    dayTaskList.length > 0 ? 'has-tasks' : ''
  ].filter(Boolean).join(' ')

  return (
    <div className={cellClassName} onClick={onClick}>
      <div className="day-header">
        <span className="day-number">{date.getDate()}</span>
      </div>
      
      <div className="day-tasks">
        {dayTaskList.slice(0, 4).map((task) => (
          <div key={task.id} className="task-item">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={(e) => {
                e.stopPropagation()
                handleTaskToggle(task.id, e.target.checked)
              }}
              className="task-checkbox"
            />
            <span 
              className={`task-title ${task.completed ? 'completed' : ''}`}
              style={{
                backgroundColor: task.backgroundColor || undefined,
                color: task.backgroundColor ? '#fff' : undefined
              }}
              title={task.title}
            >
              {task.title}
            </span>
          </div>
        ))}
        
        {/* 显示更多任务的指示器 */}
        {dayTaskList.length > 4 && (
          <div className="more-tasks-indicator">
            +{dayTaskList.length - 4} more
          </div>
        )}
      </div>
    </div>
  )
}