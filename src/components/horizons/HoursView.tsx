import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TimeBlockModal } from './TimeBlockModal'
import { TimeBlockComponent } from './TimeBlockComponent'

export const HoursView: React.FC = () => {
  const [currentDate] = useState(new Date())
  const [showModal, setShowModal] = useState(false)
  const [selectedHour, setSelectedHour] = useState<number | undefined>()
  const { timeBlocks, loading } = useData()
  
  const hours = Array.from({ length: 24 }, (_, i) => i)
  
  const getTimeBlocksForHour = (hour: number) => {
    return timeBlocks.filter(block => {
      const blockHour = block.startTime.getHours()
      return blockHour === hour
    })
  }

  const handleAddTask = (hour: number) => {
    setSelectedHour(hour)
    setShowModal(true)
  }

  const filteredTimeBlocks = timeBlocks.filter(block => {
    const blockDate = new Date(block.startTime)
    return blockDate.toDateString() === currentDate.toDateString()
  })
  console.log('Filtered time blocks:', filteredTimeBlocks)

  if (loading) {
    return <div className="loading">Loading time blocks...</div>
  }
  
  return (
    <div className="hours-view">
      <div className="view-header">
        <h2>Hours View</h2>
        <p>{currentDate.toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>
      </div>
      
      <div className="hours-grid">
        {hours.map(hour => {
          const time = new Date(currentDate)
          time.setHours(hour, 0, 0, 0)
          const hourTimeBlocks = getTimeBlocksForHour(hour)
          
          return (
            <div key={hour} className="hour-block">
              <div className="hour-time">
                {time.toLocaleTimeString('en-US', { 
                  hour: 'numeric', 
                  minute: '2-digit',
                  hour12: true 
                })}
              </div>
              <div className="hour-content">
                {hourTimeBlocks.length === 0 ? (
                  <div 
                    className="add-task-btn" 
                    onClick={() => handleAddTask(hour)}
                  >
                    + Add Task
                  </div>
                ) : (
                  <div className="hour-time-blocks">
                    {hourTimeBlocks.map(block => (
                      <TimeBlockComponent 
                        key={block.id} 
                        timeBlock={block}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <TimeBlockModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        selectedDate={currentDate}
        selectedHour={selectedHour}
      />
    </div>
  )
}