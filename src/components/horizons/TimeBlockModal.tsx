import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'

interface TimeBlockModalProps {
  isOpen: boolean
  onClose: () => void
  selectedDate?: Date
  selectedHour?: number
}

export const TimeBlockModal: React.FC<TimeBlockModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  selectedHour
}) => {
  const { createTask, createTimeBlock } = useData()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [color, setColor] = useState('#3B82F6')

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !startTime || !endTime) return

    try {
      // Create the task first
      const taskData = {
        title: title.trim(),
        description: description.trim() || undefined,
        completed: false,
        priority,
        tags: [],
        dueDate: selectedDate || new Date(),
        horizon: 'days' as const
      }

      const task = await createTask(taskData)

      // Create the time block
      const startDate = selectedDate || new Date()
      const [startHour, startMinute] = startTime.split(':')
      const [endHour, endMinute] = endTime.split(':')

      const timeBlockData = {
        taskId: task.id,
        startTime: new Date(
          startDate.getFullYear(),
          startDate.getMonth(),
          startDate.getDate(),
          parseInt(startHour),
          parseInt(startMinute)
        ),
        endTime: new Date(
          startDate.getFullYear(),
          startDate.getMonth(),
          startDate.getDate(),
          parseInt(endHour),
          parseInt(endMinute)
        ),
        title: title.trim(),
        description: description.trim() || undefined,
        color
      }

      await createTimeBlock(timeBlockData)
      
      // Reset form and close
      setTitle('')
      setDescription('')
      setPriority('medium')
      setStartTime('')
      setEndTime('')
      setColor('#3B82F6')
      onClose()
    } catch (error) {
      console.error('Error creating time block:', error)
    }
  }

  const getDefaultTimes = () => {
    if (selectedHour !== undefined) {
      const start = `${selectedHour.toString().padStart(2, '0')}:00`
      const end = `${(selectedHour + 1).toString().padStart(2, '0')}:00`
      return { start, end }
    }
    return { start: '09:00', end: '10:00' }
  }

  const defaultTimes = getDefaultTimes()

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>Create Time Block</h3>
          <button onClick={onClose} className="close-btn">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="time-block-form">
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter task description..."
              rows={3}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="startTime">Start Time *</label>
              <input
                type="time"
                id="startTime"
                value={startTime || defaultTimes.start}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="endTime">End Time *</label>
              <input
                type="time"
                id="endTime"
                value={endTime || defaultTimes.end}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="priority">Priority</label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="color">Color</label>
              <input
                type="color"
                id="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="color-picker"
              />
            </div>
          </div>

          {selectedDate && (
            <div className="form-group">
              <label>Date</label>
              <div className="date-display">
                {selectedDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
            </div>
          )}

          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Time Block
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}