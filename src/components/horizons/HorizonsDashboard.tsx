import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { ActiveView } from '../../types'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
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
  const [currentDate, setCurrentDate] = useState(new Date())

  // Helper function to get week start (Monday)
  const getWeekStart = (date: Date) => {
    const weekStart = new Date(date)
    const dayOfWeek = date.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1) // If Sunday (0), go back 6 days, otherwise go back (dayOfWeek - 1) days
    weekStart.setDate(date.getDate() + mondayOffset)
    weekStart.setHours(0, 0, 0, 0)
    return weekStart
  }

  // Day Navigation functions
  const goToPrevDay = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() - 1)
      
      // 添加年份限制
      if (newDate.getFullYear() < 2020) {
        return new Date(2020, 0, 1) // 限制最早到2020年1月1日
      }
      
      return newDate
    })
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  const goToNextDay = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() + 1)
      
      // 添加年份限制
      if (newDate.getFullYear() > 2050) {
        return new Date(2050, 11, 31) // 限制最晚到2050年12月31日
      }
      
      return newDate
    })
  }

  // Week Navigation functions
  const goToPrevWeek = () => {
    setCurrentDate(prevDate => {
      const currentWeekStart = getWeekStart(prevDate)
      const prevWeekStart = new Date(currentWeekStart)
      prevWeekStart.setDate(currentWeekStart.getDate() - 7)
      
      // 添加年份限制
      if (prevWeekStart.getFullYear() < 2020) {
        return new Date(2020, 0, 1)
      }
      
      return prevWeekStart // Day列切换到前一周的第一天（周一）
    })
  }

  const goToNextWeek = () => {
    setCurrentDate(prevDate => {
      const currentWeekStart = getWeekStart(prevDate)
      const nextWeekStart = new Date(currentWeekStart)
      nextWeekStart.setDate(currentWeekStart.getDate() + 7)
      
      // 添加年份限制
      if (nextWeekStart.getFullYear() > 2050) {
        return new Date(2050, 11, 31)
      }
      
      return nextWeekStart // Day列切换到下一周的第一天（周一）
    })
  }

  // Month Navigation functions
  const goToPrevMonth = () => {
    setCurrentDate(prevDate => {
      const prevMonth = new Date(prevDate.getFullYear(), prevDate.getMonth() - 1, 1)
      
      // 添加年份限制
      if (prevMonth.getFullYear() < 2020) {
        return new Date(2020, 0, 1)
      }
      
      return prevMonth // Day列切换到前一月的第一天
    })
  }

  const goToNextMonth = () => {
    setCurrentDate(prevDate => {
      const nextMonth = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 1)
      
      // 添加年份限制
      if (nextMonth.getFullYear() > 2050) {
        return new Date(2050, 11, 31)
      }
      
      return nextMonth // Day列切换到下一月的第一天
    })
  }

  // Year Navigation functions
  const goToPrevYear = () => {
    setCurrentDate(prevDate => {
      const prevYear = new Date(prevDate.getFullYear() - 1, 0, 1)
      
      // 添加年份限制
      if (prevYear.getFullYear() < 2020) {
        return new Date(2020, 0, 1)
      }
      
      return prevYear // Day列切换到前一年的第一天（1月1日）
    })
  }

  const goToNextYear = () => {
    setCurrentDate(prevDate => {
      const nextYear = new Date(prevDate.getFullYear() + 1, 0, 1)
      
      // 添加年份限制
      if (nextYear.getFullYear() > 2050) {
        return new Date(2050, 11, 31)
      }
      
      return nextYear // Day列切换到下一年的第一天（1月1日）
    })
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentDate <= new Date(2020, 0, 1)
  const isNextDisabled = currentDate >= new Date(2050, 11, 31)

  // Helper function to check if Today button should be disabled
  // All navigation levels use the same logic: check if current date is today
  const isTodayDisabled = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const currentDateNormalized = new Date(currentDate)
    currentDateNormalized.setHours(0, 0, 0, 0)
    
    return currentDateNormalized.toDateString() === today.toDateString()
  }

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
        <div className="dashboard-columns">
          <DayColumn 
            referenceDate={currentDate}
            onPrev={goToPrevDay}
            onToday={goToToday}
            onNext={goToNextDay}
            prevDisabled={isPrevDisabled}
            nextDisabled={isNextDisabled}
            todayDisabled={isTodayDisabled()}
          />
          <WeekColumn 
            referenceDate={currentDate}
            onPrev={goToPrevWeek}
            onToday={goToToday}
            onNext={goToNextWeek}
            prevDisabled={isPrevDisabled}
            nextDisabled={isNextDisabled}
            todayDisabled={isTodayDisabled()}
          />
          <MonthColumn 
            referenceDate={currentDate}
            onPrev={goToPrevMonth}
            onToday={goToToday}
            onNext={goToNextMonth}
            prevDisabled={isPrevDisabled}
            nextDisabled={isNextDisabled}
            todayDisabled={isTodayDisabled()}
          />
          <YearColumn 
            referenceDate={currentDate}
            onPrev={goToPrevYear}
            onToday={goToToday}
            onNext={goToNextYear}
            prevDisabled={isPrevDisabled}
            nextDisabled={isNextDisabled}
            todayDisabled={isTodayDisabled()}
          />
        </div>
      </div>
    )
  }

  const renderSingleView = () => {
    switch (activeView) {
      case 'hours':
        return <div style={{ display: 'none' }}><HoursView /></div>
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