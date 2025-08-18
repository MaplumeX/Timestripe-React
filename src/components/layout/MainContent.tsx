import React from 'react'
import { ActiveModule, ActiveView } from '../../types'
import { HorizonsDashboard } from '../horizons/HorizonsDashboard'
import { ProgressView } from '../progress/ProgressView'

interface MainContentProps {
  activeModule: ActiveModule
  activeView: ActiveView
}

export const MainContent: React.FC<MainContentProps> = ({
  activeModule,
  activeView
}) => {
  const renderContent = () => {
    switch (activeModule) {
      case 'horizons':
        return <HorizonsDashboard activeView={activeView} />
      case 'progress':
        return <ProgressView />
      case 'calendar':
        return (
          <div className="content-body">
            <div style={{ padding: '24px', textAlign: 'center', color: '#6c757d' }}>
              <h2>日历</h2>
              <p>日历模块即将推出</p>
            </div>
          </div>
        )
      default:
        return (
          <div className="content-body">
            <div style={{ padding: '24px', textAlign: 'center', color: '#6c757d' }}>
              <h2>{activeModule.charAt(0).toUpperCase() + activeModule.slice(1)}</h2>
              <p>This module is coming soon</p>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="main-content">
      {renderContent()}
    </div>
  )
}