/**
 * 组件：TimelineGroup
 * 职责：渲染某一天的活动分组标题与该组内的活动项列表。
 * 设计：
 * - 纯展示组件：无内部状态；接收格式化函数与点击回调透传给子项。
 */
import React from 'react'
import { ActivityLog } from '../../../types'
import { ActivityItem } from './ActivityItem'

/**
 * TimelineGroup 组件入参
 * @property date 日期键（toDateString 格式）
 * @property activities 当前日期下的活动列表
 * @property formatDate 日期标题格式化函数
 * @property onGoalClick 目标点击回调
 */
interface TimelineGroupProps {
  date: string
  activities: ActivityLog[]
  formatDate: (dateString: string) => string
  onGoalClick?: (goalId: string) => void
}

export const TimelineGroup: React.FC<TimelineGroupProps> = ({ 
  date, 
  activities, 
  formatDate,
  onGoalClick
}) => {
  return (
    <div className="timeline-group">
      <div className="timeline-date-header">
        <h3>{formatDate(date)}</h3>
      </div>
      <div className="timeline-activities">
        {activities.map(activity => (
          <ActivityItem 
            key={activity.id} 
            activity={activity} 
            onGoalClick={onGoalClick}
          />
        ))}
      </div>
    </div>
  )
}
