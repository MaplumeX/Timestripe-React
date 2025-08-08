import React from 'react'
import { ActiveModule, ActiveView } from '../../types'
import { HorizonsDashboard } from '../horizons/HorizonsDashboard'

interface MainContentProps {
  activeModule: ActiveModule
  activeView: ActiveView
}

export const MainContent: React.FC<MainContentProps> = ({
  activeModule,
  activeView
}) => {
  const renderContent = () => {
    if (activeModule === 'horizons') {
      return <HorizonsDashboard activeView={activeView} />
    }
    
    return (
      <div className="content-body">
        <div style={{ padding: '24px', textAlign: 'center', color: '#6c757d' }}>
          <h2>{activeModule.charAt(0).toUpperCase() + activeModule.slice(1)}</h2>
          <p>This module is coming soon</p>
        </div>
      </div>
    )
  }

  return (
    <div className="main-content">
      <div className="content-header">
        <h1 className="content-title">
          {activeModule === 'horizons' ? 'Horizons' : 
           activeModule === 'calendar' ? 'Calendar' : 'Progress'}
        </h1>
      </div>
      {renderContent()}
    </div>
  )
}