import React from 'react'
import { TimeBlock } from '../../types'
import { useData } from '../../contexts/DataContext'

interface TimeBlockComponentProps {
  timeBlock: TimeBlock
  onEdit?: (timeBlock: TimeBlock) => void
  onDelete?: (id: string) => void
}

export const TimeBlockComponent: React.FC<TimeBlockComponentProps> = ({
  timeBlock,
  onEdit,
  onDelete
}) => {
  const { updateTask, deleteTask, deleteTimeBlock } = useData()

  const handleComplete = async () => {
    try {
      // Find the associated task and mark it as completed
      const task = await useData().getTaskById(timeBlock.taskId)
      if (task) {
        await updateTask(task.id, { completed: !task.completed })
      }
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }

  const handleDelete = async () => {
    try {
      await deleteTimeBlock(timeBlock.id)
      // Also delete the associated task
      await deleteTask(timeBlock.taskId)
      onDelete?.(timeBlock.id)
    } catch (error) {
      console.error('Error deleting time block:', error)
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const duration = Math.round((timeBlock.endTime.getTime() - timeBlock.startTime.getTime()) / (1000 * 60))

  return (
    <div 
      className="time-block"
      style={{ 
        backgroundColor: timeBlock.color ? `${timeBlock.color}20` : '#3B82F620',
        borderLeft: `4px solid ${timeBlock.color || '#3B82F6'}`,
        top: `${(timeBlock.startTime.getHours() * 60 + timeBlock.startTime.getMinutes()) * 0.8}px`,
        height: `${duration * 0.8}px`
      }}
    >
      <div className="time-block-header">
        <div className="time-block-time">
          {formatTime(timeBlock.startTime)} - {formatTime(timeBlock.endTime)}
        </div>
        <div className="time-block-actions">
          <button 
            onClick={handleComplete}
            className="complete-btn"
            title="Mark as complete"
          >
            ✓
          </button>
          <button 
            onClick={() => onEdit?.(timeBlock)}
            className="edit-btn"
            title="Edit time block"
          >
            ✏️
          </button>
          <button 
            onClick={handleDelete}
            className="delete-btn"
            title="Delete time block"
          >
            🗑️
          </button>
        </div>
      </div>
      
      <div className="time-block-content">
        <h4 className="time-block-title">{timeBlock.title}</h4>
        {timeBlock.description && (
          <p className="time-block-description">{timeBlock.description}</p>
        )}
      </div>
    </div>
  )
}