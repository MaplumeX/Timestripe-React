import React from 'react'
import { ActiveModule, ActiveView } from '../../types'

interface SecondarySidebarProps {
  activeModule: ActiveModule
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
}

export const SecondarySidebar: React.FC<SecondarySidebarProps> = ({
  activeModule,
  activeView,
  onViewChange
}) => {
  if (activeModule !== 'horizons') {
    return (
      <div className="secondary-sidebar">
        <div className="sidebar-section">
          <div className="sidebar-title">Coming Soon</div>
          <div className="sidebar-item">{activeModule} module</div>
        </div>
      </div>
    )
  }

  const horizonViews = [
    { id: 'dashboard' as const, label: 'Horizons' },
    { id: 'hours' as const, label: 'Hours' },
    { id: 'days' as const, label: 'Days' },
    { id: 'weeks' as const, label: 'Weeks' },
    { id: 'months' as const, label: 'Months' },
    { id: 'years' as const, label: 'Years' }
  ]

  const curationItems = [
    { id: 'pinned', label: 'Pinned' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'boards', label: 'Boards' }
  ]

  return (
    <div className="secondary-sidebar">
      <div className="sidebar-section">
        <div className="sidebar-title">Horizons</div>
        {horizonViews.map((view) => (
          <button
            key={view.id}
            className={`sidebar-item ${activeView === view.id ? 'active' : ''}`}
            onClick={() => onViewChange(view.id)}
          >
            {view.label}
          </button>
        ))}
      </div>
      
      <div className="sidebar-section">
        <div className="sidebar-title">Curation</div>
        {curationItems.map((item) => (
          <button
            key={item.id}
            className="sidebar-item"
            onClick={() => console.log(`${item.label} clicked`)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}