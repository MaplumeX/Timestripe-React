import React from 'react'
import { useData } from '../../contexts/DataContext'
import { ActiveView } from '../../types'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { HoursView } from './HoursView'
import { DaysView } from './DaysView'
import { WeeksView } from './WeeksView'
import { MonthsView } from './MonthsView'
import { YearsView } from './YearsView'

interface HorizonsDashboardProps {
  activeView: ActiveView
}

export const HorizonsDashboard: React.FC<HorizonsDashboardProps> = ({
  activeView
}) => {
  const { loading, error } = useData()

  const renderDashboardView = () => {
    if (loading) {
      return (
        <div className="horizons-dashboard">
          <div className="loading">
            <div>Loading dashboard...</div>
          </div>
        </div>
      )
    }

    if (error) {
      return (
        <div className="horizons-dashboard">
          <div className="error-state">
            <div>Error loading data: {error}</div>
          </div>
        </div>
      )
    }

    return (
      <div className="horizons-dashboard">
        <div className="dashboard-header">
          <h2>Horizons Overview</h2>
          <p>Your tasks and goals across different time horizons</p>
        </div>
        <div className="dashboard-columns">
          <DayColumn />
          <WeekColumn />
          <MonthColumn />
        </div>
      </div>
    )
  }

  const renderSingleView = () => {
    switch (activeView) {
      case 'hours':
        return <HoursView />
      case 'days':
        return <DaysView />
      case 'weeks':
        return <WeeksView />
      case 'months':
        return <MonthsView />
      case 'years':
        return <YearsView />
      default:
        return renderDashboardView()
    }
  }

  return (
    <div className="content-body">
      {activeView === 'dashboard' ? renderDashboardView() : renderSingleView()}
    </div>
  )
}