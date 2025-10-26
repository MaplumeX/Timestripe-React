/**
 * 组件：ActivityTimeline
 * 职责：将活动记录按日期分组并排序，渲染为时间线。
 * 设计：
 * - 分组：以 toDateString() 作为日期键进行归类。
 * - 排序：日期组按日降序，组内按时间戳降序。
 * - 展示：委托给 TimelineGroup 渲染具体分组与 ActivityItem。
 */
import React from 'react'
import { ActivityLog } from '../../types'
import { TimelineGroup } from './components/TimelineGroup'
import './components/ActivityItem.scss'

/**
 * ActivityTimeline 组件入参
 * @property activities 活动记录列表
 * @property onGoalClick 点击活动内目标标题时回调
 */
interface ActivityTimelineProps {
  activities: ActivityLog[]
  onGoalClick?: (goalId: string) => void
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ activities, onGoalClick }) => {
  // 归类：按自然日分组
  const groupedActivities = activities.reduce((groups, activity) => {
    const date = new Date(activity.timestamp)
    const dateKey = date.toDateString()
    
    if (!groups[dateKey]) {
      groups[dateKey] = []
    }
    
    groups[dateKey].push(activity)
    return groups
  }, {} as Record<string, ActivityLog[]>)

  // 排序：组级/组内按时间降序
  const sortedDates = Object.keys(groupedActivities).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  )

  sortedDates.forEach(dateKey => {
    groupedActivities[dateKey].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  })

  // UI：日期标题文案（今天/昨天/本地化）
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return '今天'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return '昨天'
    } else {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    }
  }

  return (
    <div className="activity-timeline">
      {sortedDates.length === 0 ? null : (
        sortedDates.map(dateKey => (
          <TimelineGroup
            key={dateKey}
            date={dateKey}
            activities={groupedActivities[dateKey]}
            formatDate={formatDate}
            onGoalClick={onGoalClick}
          />
        ))
      )}
    </div>
  )
}
