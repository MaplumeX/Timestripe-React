import React from 'react'

interface ViewNavigationProps {
  onPrev: () => void
  onToday: () => void
  onNext: () => void
  todayLabel?: string
  prevDisabled?: boolean
  nextDisabled?: boolean
  todayDisabled?: boolean
  className?: string
}

export const ViewNavigation: React.FC<ViewNavigationProps> = ({
  onPrev,
  onToday,
  onNext,
  todayLabel = 'Today',
  prevDisabled = false,
  nextDisabled = false,
  todayDisabled = false,
  className = 'view-navigation'
}) => {
  const handlePrev = () => {
    if (!prevDisabled) {
      onPrev()
    }
  }

  const handleNext = () => {
    if (!nextDisabled) {
      onNext()
    }
  }

  const handleToday = () => {
    if (!todayDisabled) {
      onToday()
    }
  }

  return (
    <div className={className}>
      <button
        className="nav-btn prev-btn"
        onClick={handlePrev}
        disabled={prevDisabled}
        title="Previous"
      >
        &lt;
      </button>
      <button
        className="nav-btn today-btn"
        onClick={handleToday}
        disabled={todayDisabled}
        title={todayLabel}
      >
        {todayLabel}
      </button>
      <button
        className="nav-btn next-btn"
        onClick={handleNext}
        disabled={nextDisabled}
        title="Next"
      >
        &gt;
      </button>
    </div>
  )
}