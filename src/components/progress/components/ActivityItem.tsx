import React, { useState, useEffect } from 'react'
import { ActivityLog } from '../../../types'
import { useData } from '../../../contexts/DataContext'
import { AddIcon, DeleteIcon, EditIcon, NotesIcon, CheckIcon } from '../../icons'

interface ActivityItemProps {
  activity: ActivityLog
  onGoalClick?: (goalId: string) => void
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ activity, onGoalClick }) => {
  const { getGoalById } = useData()
  const [parentGoalTitle, setParentGoalTitle] = useState<string | null>(null)

  // 获取父目标标题
  useEffect(() => {
    const fetchParentGoalTitle = async () => {
      if (activity.metadata?.parentGoalId) {
        try {
          const parentGoal = await getGoalById(activity.metadata.parentGoalId)
          if (parentGoal) {
            setParentGoalTitle(parentGoal.title)
          }
        } catch (error) {
          console.error('Failed to fetch parent goal:', error)
          setParentGoalTitle(null)
        }
      }
    }

    fetchParentGoalTitle()
  }, [activity.metadata?.parentGoalId, getGoalById])
  const getActivityIcon = (type: ActivityLog['type']) => {
    const size = 14
    switch (type) {
      case 'goal_created':
        return <AddIcon size={size} />
      case 'goal_completed':
        return <CheckIcon size={size} />
      case 'goal_deleted':
        return <DeleteIcon size={size} />
      case 'goal_updated':
        return <EditIcon size={size} />
      default:
        return <NotesIcon size={size} />
    }
  }

  const getActivityText = (type: ActivityLog['type']) => {
    switch (type) {
      case 'goal_created':
        return '创建了'
      case 'goal_completed':
        return '完成了'
      case 'goal_deleted':
        return '删除了'
      case 'goal_updated':
        return '更新了'
      default:
        return '操作了'
    }
  }

  const getEntityTypeText = (entityType: ActivityLog['entityType']) => {
    switch (entityType) {
      case 'goal':
        return '目标'
      case 'subgoal':
        return '子目标'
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
        <div className="activity-icon" aria-hidden>
          {getActivityIcon(activity.type)}
        </div>
        
        <div className="activity-details">
          <div className="activity-main">
            <span className="activity-action">
              {getActivityText(activity.type)}
            </span>
            <span className="activity-entity-type">
              {getEntityTypeText(activity.entityType)}
              &nbsp;
            </span>
            <span 
              className={`activity-title ${activity.type !== 'goal_deleted' ? 'clickable' : ''}`}
              onClick={() => {
                if (activity.type !== 'goal_deleted' && onGoalClick && activity.entityId) {
                  onGoalClick(activity.entityId)
                }
              }}
            >
              {activity.title}
            </span>
          </div>
          
          {activity.description && (
            <div className="activity-description">
              {activity.description}
            </div>
          )}
          
          {parentGoalTitle && (
            <div className="activity-parent">
              父目标: {parentGoalTitle}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
