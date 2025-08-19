import React from 'react'
import { ActivityLog } from '../../types'
import { TimelineGroup } from './components/TimelineGroup'
import './components/ActivityItem.css'

interface ActivityTimelineProps {
  activities: ActivityLog[]
  onTaskClick?: (taskId: string) => void
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ activities, onTaskClick }) => {
  // 按日期分组活动
  const groupedActivities = activities.reduce((groups, activity) => {
    const date = new Date(activity.timestamp)
    const dateKey = date.toDateString()
    
    if (!groups[dateKey]) {
      groups[dateKey] = []
    }
    
    groups[dateKey].push(activity)
    return groups
  }, {} as Record<string, ActivityLog[]>)

  // 按时间倒序排列日期组
  const sortedDates = Object.keys(groupedActivities).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  )

  // 为每个日期组内的活动按时间倒序排列
  sortedDates.forEach(dateKey => {
    groupedActivities[dateKey].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  })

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
      {sortedDates.length === 0 ? (
        <div className="empty-state">
          <div className="empty-message">暂无活动记录</div>
        </div>
      ) : (
        sortedDates.map(dateKey => (
          <TimelineGroup
            key={dateKey}
            date={dateKey}
            activities={groupedActivities[dateKey]}
            formatDate={formatDate}
            onTaskClick={onTaskClick}
          />
        ))
      )}
    </div>
  )
}