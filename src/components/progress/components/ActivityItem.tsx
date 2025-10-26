/**
 * 组件：ActivityItem
 * 职责：展示单条活动记录，包含时间、动作、目标标题与可选父目标信息。
 * 设计：
 * - 数据：必要字段来自 ActivityLog；当存在 parentGoalId 时懒加载父目标标题。
 * - 交互：非删除类活动允许点击标题触发 onGoalClick。
 * - UI：按活动类型展示对应图标与动作文案。
 */
import React, { useState, useEffect } from 'react'
import { ActivityLog } from '../../../types'
import { useData } from '../../../contexts/DataContext'
import { AddIcon, DeleteIcon, EditIcon, NotesIcon, CheckIcon } from '../../icons'

/**
 * ActivityItem 组件入参
 * @property activity 活动记录对象
 * @property onGoalClick 目标标题点击回调
 */
interface ActivityItemProps {
  activity: ActivityLog
  onGoalClick?: (goalId: string) => void
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ activity, onGoalClick }) => {
  const { getGoalById } = useData()
  // 状态：父目标标题（按需加载）
  const [parentGoalTitle, setParentGoalTitle] = useState<string | null>(null)

  // 副作用：存在 parentGoalId 时获取父目标标题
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
  // UI：类型对应图标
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

  // UI：类型对应动作文案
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

  // UI：实体类型文案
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

  // UI：时间戳 → HH:mm 文案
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
