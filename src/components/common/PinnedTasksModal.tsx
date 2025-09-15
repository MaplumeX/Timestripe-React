import React, { useRef, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { CloseIcon, PinIcon } from '../icons'
import { formatDay, formatMonth } from '../../utils/dateUtils'

interface PinnedTasksModalProps {
  isOpen: boolean
  onClose: () => void
  onNavigateToTask?: (task: Task) => void
}

export const PinnedTasksModal: React.FC<PinnedTasksModalProps> = ({
  isOpen,
  onClose,
  onNavigateToTask
}) => {
  const modalRef = useRef<HTMLDivElement>(null)
  const { pinnedTasks, toggleTaskPin } = useData()

  // 点击外部关闭modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, onClose])

  // ESC键关闭modal
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [isOpen, onClose])

  // 取消收藏任务
  const handleUnpinTask = async (taskId: string) => {
    try {
      await toggleTaskPin(taskId)
    } catch (error) {
      console.error('Failed to unpin task:', error)
    }
  }

  // 导航到任务
  const handleNavigateToTask = (task: Task) => {
    if (onNavigateToTask) {
      onNavigateToTask(task)
    }
  }

  // 格式化任务日期显示
  const formatTaskDate = (task: Task) => {
    switch (task.horizon) {
      case 'days':
        if (task.plannedDay) {
          const date = new Date(task.plannedDay)
          return `${formatMonth(date, 'chinese')} ${date.getDate()}日 - ${formatDay(date, 'chinese')}`
        }
        break
      case 'weeks':
        return task.plannedWeek ? `${task.plannedYear}年 第${task.plannedWeek}周` : ''
      case 'months':
        return task.plannedMonth ? `${task.plannedYear}年 ${task.plannedMonth}月` : ''
      case 'years':
        return `${task.plannedYear}年`
      default:
        return ''
    }
    return ''
  }

  if (!isOpen) return null

  return (
    <div className="timestripe-modal-overlay">
      <div className="timestripe-modal pinned-tasks-modal" ref={modalRef}>
        {/* Header */}
        <div className="timestripe-header">
          <div className="header-left">
            <h2 className="modal-title">收藏任务</h2>
          </div>
          <div className="header-right">
            <button 
              className="header-icon" 
              onClick={onClose}
              title="关闭"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="timestripe-content">
          {pinnedTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <PinIcon size="large" />
              </div>
              <div className="empty-title">暂无收藏任务</div>
              <div className="empty-description">
                在任务编辑界面点击 Pin 按钮可以收藏任务
              </div>
            </div>
          ) : (
            <div className="pinned-tasks-list">
              {pinnedTasks.map((task) => (
                <div key={task.id} className="pinned-task-item">
                  <div className="task-info">
                    {/* 任务颜色指示器 */}
                    {task.backgroundColor && (
                      <div 
                        className="task-color-indicator"
                        style={{ backgroundColor: task.backgroundColor }}
                      />
                    )}
                    
                    {/* 任务内容 */}
                    <div className="task-content">
                      <div 
                        className="task-title clickable-task-title"
                        onClick={() => handleNavigateToTask(task)}
                        title="点击编辑任务"
                      >
                        <span className={`task-status ${task.completed ? 'completed' : 'pending'}`}>
                          {task.completed ? '✓' : '○'}
                        </span>
                        <span className="title-text">{task.title}</span>
                      </div>
                      
                      {task.description && (
                        <div className="task-description">{task.description}</div>
                      )}
                      
                      <div className="task-meta">
                        <span className="task-horizon">{task.horizon}</span>
                        <span className="task-date">{formatTaskDate(task)}</span>
                      </div>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="task-actions">
                    <button
                      className="action-button unpin-button"
                      onClick={() => handleUnpinTask(task.id)}
                      title="取消收藏"
                    >
                      <PinIcon />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="timestripe-footer">
          <div className="footer-info">
            {pinnedTasks.length > 0 && (
              <span className="tasks-count">
                共 {pinnedTasks.length} 个收藏任务
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}