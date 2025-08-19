import React from 'react'
import { ActivityLog } from '../../../types'

interface ActivityItemProps {
  activity: ActivityLog
  onTaskClick?: (taskId: string) => void
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ activity, onTaskClick }) => {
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

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high':
        return '#ff4757'
      case 'medium':
        return '#ffa502'
      case 'low':
        return '#2ed573'
      default:
        return '#747d8c'
    }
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
            {activity.metadata?.priority && (
              <span 
                className="activity-priority"
                style={{ color: getPriorityColor(activity.metadata.priority) }}
              >
                [{activity.metadata.priority === 'high' ? '高' : 
                  activity.metadata.priority === 'medium' ? '中' : '低'}]
              </span>
            )}
          </div>
          
          {activity.description && (
            <div className="activity-description">
              {activity.description}
            </div>
          )}
          
          {activity.metadata?.parentTaskId && (
            <div className="activity-parent">
              父任务ID: {activity.metadata.parentTaskId}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}