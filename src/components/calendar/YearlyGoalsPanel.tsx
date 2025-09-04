import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'

interface YearlyGoalsPanelProps {
  year: number
  onYearChange: (year: number) => void
}

export const YearlyGoalsPanel: React.FC<YearlyGoalsPanelProps> = ({
  year,
  onYearChange
}) => {
  const { yearTasks, updateTask } = useData()
  
  // 获取当前年份的年度目标
  const yearlyGoals = useMemo(() => {
    return yearTasks.filter(task => 
      !task.parentId && 
      task.plannedYear === year
    )
  }, [yearTasks, year])

  const handlePrevYear = () => onYearChange(year - 1)
  const handleNextYear = () => onYearChange(year + 1)

  const handleGoalToggle = async (goalId: string, completed: boolean) => {
    try {
      await updateTask(goalId, { completed })
    } catch (error) {
      console.error('Failed to update goal:', error)
    }
  }

  return (
    <div className="yearly-goals-panel">
      <div className="panel-header">
        <button 
          onClick={handlePrevYear} 
          className="nav-btn"
          aria-label="上一年"
        >
          ‹
        </button>
        <h3 className="year-title">{year}</h3>
        <button 
          onClick={handleNextYear} 
          className="nav-btn"
          aria-label="下一年"
        >
          ›
        </button>
      </div>
      
      <div className="goals-list">
        {yearlyGoals.length === 0 ? (
          <div className="empty-state">
            <p>暂无年度目标</p>
            <p className="empty-hint">设定你今年想要实现的重大目标</p>
          </div>
        ) : (
          yearlyGoals.map(goal => (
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