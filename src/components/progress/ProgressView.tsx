import React, { useState, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'
import { ActivityTimeline } from './ActivityTimeline'
import { FilterMenu } from './FilterMenu'
import { DateRangeMenu } from './DateRangeMenu'
import { TaskEditModal } from '../common/TaskEditModal'
import { ActivityLog, Task } from '../../types'
import { DateFilter, getDateRange } from '../../utils/dateFilters'
import './ProgressView.css'

export const ProgressView: React.FC = () => {
  const { loading, error, getActivityLogsByWorkspace, getTaskById, updateTask, deleteTask, activeWorkspaceId } = useData()
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [filteredActivities, setFilteredActivities] = useState<ActivityLog[]>([])
  const [typeFilter, setTypeFilter] = useState<Array<'all' | 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'>>(['all'])
  const [dateFilter, setDateFilter] = useState<DateFilter>({
    type: 'thisWeek',
    label: '本周',
    icon: '📅',
    startDate: getDateRange('thisWeek').start,
    endDate: getDateRange('thisWeek').end
  })
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)

  useEffect(() => {
    const loadActivities = async () => {
      if (!activeWorkspaceId) return  // 确保有活跃工作空间
      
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

  const handleTaskClick = async (taskId: string) => {
    try {
      const task = await getTaskById(taskId)
      if (task) {
        setSelectedTask(task)
        setIsTaskModalOpen(true)
      }
    } catch (error) {
      console.error('Failed to load task:', error)
    }
  }

  const handleTaskUpdated = async (updates: Partial<Task>) => {
    if (!selectedTask) return
    try {
      await updateTask(selectedTask.id, updates)
      setIsTaskModalOpen(false)
      setSelectedTask(null)
    } catch (error) {
      console.error('Failed to update task:', error)
    }
  }

  const handleTaskDeleted = async (taskId: string) => {
    try {
      await deleteTask(taskId)
      setIsTaskModalOpen(false)
      setSelectedTask(null)
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  }

  const handleTaskModalClose = () => {
    setIsTaskModalOpen(false)
    setSelectedTask(null)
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
      
      <ActivityTimeline activities={filteredActivities} onTaskClick={handleTaskClick} />
      
      {/* 任务编辑模态框 */}
      <TaskEditModal
        isOpen={isTaskModalOpen}
        onClose={handleTaskModalClose}
        task={selectedTask}
        onTaskUpdated={handleTaskUpdated}
        onTaskDeleted={handleTaskDeleted}
      />
    </div>
  )
}