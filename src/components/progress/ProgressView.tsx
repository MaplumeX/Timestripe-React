/**
 * 组件：ProgressView
 * 职责：展示活动记录时间线，提供类型/时间范围筛选，并支持直接打开目标编辑。
 * 设计：
 * - 数据源：通过 DataContext 依据 activeWorkspaceId 读取活动日志。
 * - 筛选：FilterMenu 负责活动类型筛选；DateRangeMenu 负责时间范围筛选。
 * - 展示：ActivityTimeline 按天分组渲染；GoalEditModal 提供目标查看/编辑/删除。
 * - 状态：提供加载/错误/空态处理。
 * 性能：仅在依赖变更时加载与过滤，避免不必要重算。
 */
import React, { useState, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'
import { ActivityTimeline } from './ActivityTimeline'
import { FilterMenu } from './FilterMenu'
import { DateRangeMenu } from './DateRangeMenu'
import { GoalEditModal } from '../common/GoalEditModal'
import { ActivityLog, Goal } from '../../types'
import { DateFilter, getDateRange } from '../../utils/dateFilters'
import './ProgressView.scss'

export const ProgressView: React.FC = () => {
  const { loading, error, getActivityLogsByWorkspace, getGoalById, updateGoal, deleteGoal, activeWorkspaceId } = useData()
  // 状态：原始活动、筛选后活动、筛选条件与目标编辑态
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

  // 副作用：按时间范围与工作空间加载活动日志
  useEffect(() => {
    const loadActivities = async () => {
      if (activeWorkspaceId === undefined || activeWorkspaceId === null) return
      
      try {
        let data: ActivityLog[] = []
        if (dateFilter.startDate && dateFilter.endDate) {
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

  // 副作用：根据类型与时间筛选活动
  useEffect(() => {
    let filtered = activities
    
    if (!typeFilter.includes('all')) {
      filtered = filtered.filter(activity => typeFilter.includes(activity.type))
    }
    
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

  // 事件：保存目标更新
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

  // 事件：删除目标
  const handleGoalDeleted = async (goalId: string) => {
    try {
      await deleteGoal(goalId)
      setIsGoalModalOpen(false)
      setSelectedGoal(null)
    } catch (error) {
      console.error('Failed to delete goal:', error)
    }
  }

  // 事件：关闭目标编辑模态框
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
      
      <ActivityTimeline activities={filteredActivities} onGoalClick={handleGoalClick} />
      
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
