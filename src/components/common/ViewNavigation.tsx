import React, { useState } from 'react'

interface ViewNavigationProps {
  onPrev: () => void
  onToday: () => void
  onNext: () => void
  todayLabel?: string
  prevDisabled?: boolean
  nextDisabled?: boolean
}

export const ViewNavigation: React.FC<ViewNavigationProps> = ({
  onPrev,
  onToday,
  onNext,
  todayLabel = 'Today',
  prevDisabled = false,
  nextDisabled = false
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
    onToday()
  }

  return (
    <div className="view-navigation">
      <button
        className="nav-btn prev-btn"
        onClick={handlePrev}
        disabled={prevDisabled}
        title="Previous"
      >
        ←
      </button>
      <button
        className="nav-btn today-btn"
        onClick={handleToday}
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
        →
      </button>
    </div>
  )
}