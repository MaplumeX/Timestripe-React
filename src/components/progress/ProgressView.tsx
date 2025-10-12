import React, { useState, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'
import { ActivityTimeline } from './ActivityTimeline'
import { FilterMenu } from './FilterMenu'
import { DateRangeMenu } from './DateRangeMenu'
import { GoalEditModal } from '../common/GoalEditModal'
import { ActivityLog, Goal } from '../../types'
import { DateFilter, getDateRange } from '../../utils/dateFilters'
import './ProgressView.css'

export const ProgressView: React.FC = () => {
  const { loading, error, getActivityLogsByWorkspace, getGoalById, updateGoal, deleteGoal, activeWorkspaceId } = useData()
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [filteredActivities, setFilteredActivities] = useState<ActivityLog[]>([])
  const [typeFilter, setTypeFilter] = useState<Array<'all' | 'goal_created' | 'goal_completed' | 'goal_deleted' | 'goal_updated'>>(['all'])
  const [dateFilter, setDateFilter] = useState<DateFilter>({
    type: 'thisWeek',
    label: '本周',
    icon: '📅',
    startDate: getDateRange('thisWeek').start,
    endDate: getDateRange('thisWeek').end
  })
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false)

  useEffect(() => {
    const loadActivities = async () => {
      if (activeWorkspaceId === undefined || activeWorkspaceId === null) return  // 确保有活跃工作空间
      
      try {
        // 根据日期筛选器获取当前工作空间的活动记录
        let data: ActivityLog[] = []
        if (dateFilter.startDate && dateFilter.endDate) {
          // 获取当前工作空间的所有记录，然后在前端按日期筛选
          const allData = await getActivityLogsByWorkspace(activeWorkspaceId, 1000)
          data = allData.filter(activity => {
            const activityDate = new Date(activity.timestamp)
            return activityDate >= dateFilter.startDate! && activityDate <= dateFilter.endDate!
          })
        } else {
          data = await getActivityLogsByWorkspace(activeWorkspaceId, 100)
        }
        setActivities(data)
      } catch (error) {
        console.error('Failed to load activities:', error)
      }
    }
    
    loadActivities()
  }, [getActivityLogsByWorkspace, activeWorkspaceId, dateFilter])

  useEffect(() => {
    let filtered = activities
    
    // 应用类型筛选
    if (!typeFilter.includes('all')) {
      filtered = filtered.filter(activity => typeFilter.includes(activity.type))
    }
    
    // 应用日期筛选（在loadActivities中已经应用了，这里作为双重保障）
    if (dateFilter.startDate && dateFilter.endDate) {
      filtered = filtered.filter(activity => {
        const activityDate = new Date(activity.timestamp)
        return activityDate >= dateFilter.startDate! && activityDate <= dateFilter.endDate!
      })
    }
    
    setFilteredActivities(filtered)
  }, [activities, typeFilter, dateFilter])

  const handleTypeFilterChange = (newFilter: typeof typeFilter) => {
    setTypeFilter(newFilter)
  }

  const handleDateFilterChange = (newFilter: DateFilter) => {
    setDateFilter(newFilter)
  }

  const handleGoalClick = async (goalId: string) => {
    try {
      const goal = await getGoalById(goalId)
      if (goal) {
        setSelectedGoal(goal)
        setIsGoalModalOpen(true)
      }
    } catch (error) {
      console.error('Failed to load goal:', error)
    }
  }

  const handleGoalUpdated = async (updates: Partial<Goal>) => {
    if (!selectedGoal) return
    try {
      await updateGoal(selectedGoal.id, updates)
      setIsGoalModalOpen(false)
      setSelectedGoal(null)
    } catch (error) {
      console.error('Failed to update goal:', error)
    }
  }

  const handleGoalDeleted = async (goalId: string) => {
    try {
      await deleteGoal(goalId)
      setIsGoalModalOpen(false)
      setSelectedGoal(null)
    } catch (error) {
      console.error('Failed to delete goal:', error)
    }
  }

  const handleGoalModalClose = () => {
    setIsGoalModalOpen(false)
    setSelectedGoal(null)
  }

  if (loading) {
    return (
      <div className="progress-view">
        <div className="loading">
          <div>加载中...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="progress-view">
        <div className="error-state">
          <div>加载失败: {error}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="progress-view">
      <div className="progress-header">
        <div className="header-left">
          <h2>活动记录</h2>
          <DateRangeMenu
            selectedFilter={dateFilter}
            onFilterChange={handleDateFilterChange}
          />
        </div>
        <div className="header-actions">
          <FilterMenu 
            selectedTypes={typeFilter}
            onTypeChange={handleTypeFilterChange}
          />
        </div>
      </div>
      
      <div className="activities-summary">
        <span className="summary-text">
          显示 {filteredActivities.length} 条活动记录
        </span>
      </div>
      
      <ActivityTimeline activities={filteredActivities} onGoalClick={handleGoalClick} />
      
      {/* 目标编辑模态框 */}
      <GoalEditModal
        isOpen={isGoalModalOpen}
        onClose={handleGoalModalClose}
        goal={selectedGoal}
        onGoalUpdated={handleGoalUpdated}
        onGoalDeleted={handleGoalDeleted}
      />
    </div>
  )
}
