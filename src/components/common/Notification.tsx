import React, { useEffect, useState } from 'react'
import { CloseIcon } from '../icons'

export interface NotificationProps {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
  onClose: (id: string) => void
}

export const Notification: React.FC<NotificationProps> = ({
  id,
  type,
  title,
  message,
  duration = 4000,
  onClose
}) => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // 进入动画
    setTimeout(() => setIsVisible(true), 10)
    
    // 自动关闭
    if (duration > 0) {
      const timer = setTimeout(() => {
        handleClose()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [duration])

  const handleClose = () => {
    setIsVisible(false)
    setTimeout(() => onClose(id), 300) // 等待退出动画完成
  }

  const getTypeColor = () => {
    switch (type) {
      case 'success': return 'var(--success-color)'
      case 'error': return 'var(--error-color)'
      case 'warning': return 'var(--warning-color)'
      case 'info': return 'var(--color-info)'
      default: return 'var(--primary-color)'
    }
  }

  const getTypeIcon = () => {
    switch (type) {
      case 'success': return '✓'
      case 'error': return '✕'
      case 'warning': return '⚠'
      case 'info': return 'ℹ'
      default: return '•'
    }
  }

  return (
    <div 
      className={`notification notification--${type} ${isVisible ? 'notification--visible' : ''}`}
      style={{ borderLeftColor: getTypeColor() }}
    >
      <div className="notification__icon" style={{ color: getTypeColor() }}>
        {getTypeIcon()}
      </div>
      <div className="notification__content">
        <div className="notification__title">{title}</div>
        {message && <div className="notification__message">{message}</div>}
      </div>
      <button 
        className="notification__close"
        onClick={handleClose}
        aria-label="关闭通知"
      >
        <CloseIcon size="small" />
      </button>
    </div>
  )
}

interface NotificationManagerProps {
  notifications: NotificationProps[]
  onRemoveNotification: (id: string) => void
}

export const NotificationManager: React.FC<NotificationManagerProps> = ({
  notifications,
  onRemoveNotification
}) => {
  if (notifications.length === 0) return null

  return (
    <div className="notification-manager">
      {notifications.map((notification) => (
        <Notification
          key={notification.id}
          {...notification}
          onClose={onRemoveNotification}
        />
      ))}
    </div>
  )
}
