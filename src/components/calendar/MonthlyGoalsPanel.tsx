import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'

interface MonthlyGoalsPanelProps {
  year: number
  month: number
  onMonthChange: (month: number) => void
}

export const MonthlyGoalsPanel: React.FC<MonthlyGoalsPanelProps> = ({
  year,
  month,
  onMonthChange
}) => {
  const { monthTasks, updateTask } = useData()
  
  const monthlyGoals = useMemo(() => {
    return monthTasks.filter(task => 
      !task.parentId &&
      task.plannedYear === year &&
      task.plannedMonth === month + 1
    )
  }, [monthTasks, year, month])

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const monthNamesZh = [
    '一月', '二月', '三月', '四月', '五月', '六月',
    '七月', '八月', '九月', '十月', '十一月', '十二月'
  ]

  const handlePrevMonth = () => {
    onMonthChange(month - 1)
  }
  
  const handleNextMonth = () => {
    onMonthChange(month + 1)
  }

  const handleGoalToggle = async (goalId: string, completed: boolean) => {
    try {
      await updateTask(goalId, { completed })
    } catch (error) {
      console.error('Failed to update goal:', error)
    }
  }

  return (
    <div className="monthly-goals-panel">
      <div className="panel-header">
        <button 
          onClick={handlePrevMonth} 
          className="nav-btn"
          aria-label="上个月"
        >
          ‹
        </button>
        <h3 className="month-title">
          {monthNames[month]}
          <span className="month-title-zh">{monthNamesZh[month]}</span>
        </h3>
        <button 
          onClick={handleNextMonth} 
          className="nav-btn"
          aria-label="下个月"
        >
          ›
        </button>
      </div>
      
      <div className="goals-list">
        {monthlyGoals.length === 0 ? (
          <div className="empty-state">
            <p>暂无月度目标</p>
            <p className="empty-hint">设定本月的关键目标和里程碑</p>
          </div>
        ) : (
          monthlyGoals.map(goal => (
            <div key={goal.id} className="goal-item">
              <input
                type="checkbox"
                checked={goal.completed}
                onChange={(e) => handleGoalToggle(goal.id, e.target.checked)}
                className="goal-checkbox"
              />
              <span className={`goal-title ${goal.completed ? 'completed' : ''}`}>
                {goal.title}
              </span>
              {goal.description && (
                <div className="goal-description">{goal.description}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}