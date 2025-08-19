import React from 'react'
import { ActivityLog } from '../../../types'
import { ActivityItem } from './ActivityItem'

interface TimelineGroupProps {
  date: string
  activities: ActivityLog[]
  formatDate: (dateString: string) => string
  onTaskClick?: (taskId: string) => void
}

export const TimelineGroup: React.FC<TimelineGroupProps> = ({ 
  date, 
  activities, 
  formatDate,
  onTaskClick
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
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
    </div>
  )
}