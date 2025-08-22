import React, { useState, useEffect } from 'react'
import { ActivityLog } from '../../../types'
import { useData } from '../../../contexts/DataContext'

interface ActivityItemProps {
  activity: ActivityLog
  onTaskClick?: (taskId: string) => void
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ activity, onTaskClick }) => {
  const { getTaskById } = useData()
  const [parentTaskTitle, setParentTaskTitle] = useState<string | null>(null)

  // 获取父任务标题
  useEffect(() => {
    const fetchParentTaskTitle = async () => {
      if (activity.metadata?.parentTaskId) {
        try {
          const parentTask = await getTaskById(activity.metadata.parentTaskId)
          if (parentTask) {
            setParentTaskTitle(parentTask.title)
          }
        } catch (error) {
          console.error('Failed to fetch parent task:', error)
          setParentTaskTitle(null)
        }
      }
    }

    fetchParentTaskTitle()
  }, [activity.metadata?.parentTaskId, getTaskById])
  const getActivityIcon = (type: ActivityLog['type']) => {
    switch (type) {
      case 'task_created':
        return '➕'
      case 'task_completed':
        return '✅'
      case 'task_deleted':
        return '🗑️'
      case 'task_updated':
        return '✏️'
      default:
        return '📝'
    }
  }

  const getActivityText = (type: ActivityLog['type']) => {
    switch (type) {
      case 'task_created':
        return '创建了'
      case 'task_completed':
        return '完成了'
      case 'task_deleted':
        return '删除了'
      case 'task_updated':
        return '更新了'
      default:
        return '操作了'
    }
  }

  const getEntityTypeText = (entityType: ActivityLog['entityType']) => {
    switch (entityType) {
      case 'task':
        return '任务'
      case 'subtask':
        return '子任务'
      default:
        return '项目'
    }
  }

  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }


  return (
    <div className={`activity-item activity-${activity.type}`}>
      <div className="activity-time">
        {formatTime(activity.timestamp)}
      </div>
      
      <div className="activity-content">
        <div className="activity-icon">
          {getActivityIcon(activity.type)}
        </div>
        
        <div className="activity-details">
          <div className="activity-main">
            <span className="activity-action">
              {getActivityText(activity.type)}
            </span>
            <span className="activity-entity-type">
              {getEntityTypeText(activity.entityType)}
            </span>
            <span 
              className={`activity-title ${activity.type !== 'task_deleted' ? 'clickable' : ''}`}
              onClick={() => {
                if (activity.type !== 'task_deleted' && onTaskClick && activity.entityId) {
                  onTaskClick(activity.entityId)
                }
              }}
            >
              "{activity.title}"
            </span>
          </div>
          
          {activity.description && (
            <div className="activity-description">
              {activity.description}
            </div>
          )}
          
          {parentTaskTitle && (
            <div className="activity-parent">
              父任务: {parentTaskTitle}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}