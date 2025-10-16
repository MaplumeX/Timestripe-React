import React from 'react'
import { ActiveModule, ActiveView } from '../../types'
import { HorizonsDashboard } from '../horizons/HorizonsDashboard'
import { ProgressView } from '../progress/ProgressView'
import { CalendarView } from '../calendar/CalendarView'
import { WorkspaceView } from '../workspace/WorkspaceView'
import { InsightView } from '../insights/InsightView'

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
        return <CalendarView />
      case 'insights':
        return <InsightView />
      case 'workspace':
        return <WorkspaceView />
      default:
        return (
          <div className="content-body">
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <h2>Unknown Module</h2>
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
