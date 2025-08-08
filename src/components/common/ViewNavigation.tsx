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
  const [isAnimating, setIsAnimating] = useState(false)

  const handlePrev = () => {
    if (!prevDisabled && !isAnimating) {
      setIsAnimating(true)
      onPrev()
      setTimeout(() => setIsAnimating(false), 400)
    }
  }

  const handleNext = () => {
    if (!nextDisabled && !isAnimating) {
      setIsAnimating(true)
      onNext()
      setTimeout(() => setIsAnimating(false), 400)
    }
  }

  const handleToday = () => {
    if (!isAnimating) {
      setIsAnimating(true)
      onToday()
      setTimeout(() => setIsAnimating(false), 400)
    }
  }

  return (
    <div className="view-navigation">
      <button
        className={`nav-btn prev-btn ${isAnimating ? 'animating' : ''}`}
        onClick={handlePrev}
        disabled={prevDisabled}
        title="Previous"
      >
        ←
      </button>
      <button
        className={`nav-btn today-btn ${isAnimating ? 'animating' : ''}`}
        onClick={handleToday}
        title={todayLabel}
      >
        {todayLabel}
      </button>
      <button
        className={`nav-btn next-btn ${isAnimating ? 'animating' : ''}`}
        onClick={handleNext}
        disabled={nextDisabled}
        title="Next"
      >
        →
      </button>
    </div>
  )
}