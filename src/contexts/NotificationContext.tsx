import React, { createContext, useContext, useState, useCallback } from 'react'
import { NotificationManager, NotificationProps } from '../components/common/Notification'

type NotificationType = 'success' | 'error' | 'warning' | 'info'

interface NotificationContextType {
  showNotification: (
    type: NotificationType,
    title: string,
    message?: string,
    duration?: number
  ) => void
  showSuccess: (title: string, message?: string) => void
  showError: (title: string, message?: string) => void
  showWarning: (title: string, message?: string) => void
  showInfo: (title: string, message?: string) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export const useNotification = () => {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider')
  }
  return context
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [notifications, setNotifications] = useState<NotificationProps[]>([])

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id))
  }, [])

  const showNotification = useCallback((
    type: NotificationType,
    title: string,
    message?: string,
    duration: number = 4000
  ) => {
    const id = `notification-${Date.now()}-${Math.random()}`
    const newNotification: NotificationProps = {
      id,
      type,
      title,
      message,
      duration,
      onClose: removeNotification
    }
    
    setNotifications(prev => [...prev, newNotification])
  }, [removeNotification])

  const showSuccess = useCallback((title: string, message?: string) => {
    showNotification('success', title, message, 3000)
  }, [showNotification])

  const showError = useCallback((title: string, message?: string) => {
    showNotification('error', title, message, 5000)
  }, [showNotification])

  const showWarning = useCallback((title: string, message?: string) => {
    showNotification('warning', title, message, 4000)
  }, [showNotification])

  const showInfo = useCallback((title: string, message?: string) => {
    showNotification('info', title, message, 4000)
  }, [showNotification])

  const contextValue: NotificationContextType = {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      <NotificationManager
        notifications={notifications}
        onRemoveNotification={removeNotification}
      />
    </NotificationContext.Provider>
  )
}