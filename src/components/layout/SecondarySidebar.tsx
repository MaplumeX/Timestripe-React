import React, { useState } from 'react'
import { ActiveModule, ActiveView } from '../../types'
import { CurationPanel } from '../horizons/CurationPanel'
import { SettingsModal } from '../common/SettingsModal'
import { SettingsIcon } from '../icons'

interface SecondarySidebarProps {
  activeModule: ActiveModule
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  onModuleChange: (module: ActiveModule) => void
}

export const SecondarySidebar: React.FC<SecondarySidebarProps> = ({
  activeModule,
  activeView,
  onViewChange,
  onModuleChange
}) => {
  const [curationTab, setCurationTab] = useState<'pinned' | 'favorites' | 'boards'>('pinned')
  const [showCuration, setShowCuration] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  
  if (activeModule !== 'horizons' && activeModule !== 'progress') {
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

  if (showCuration) {
    return (
      <div className="secondary-sidebar">
        <div className="sidebar-section">
          <button 
            className="back-btn"
            onClick={() => setShowCuration(false)}
          >
            ← Back
          </button>
        </div>
        <CurationPanel 
          activeTab={curationTab} 
          onTabChange={setCurationTab} 
        />
      </div>
    )
  }

  return (
    <div className="secondary-sidebar">
      <div className="sidebar-section">
        <div className="sidebar-title">Horizons</div>
        {horizonViews.map((view) => (
          <button
            key={view.id}
            className={`sidebar-item ${activeModule === 'horizons' && activeView === view.id ? 'active' : ''}`}
            onClick={() => {
              if (activeModule !== 'horizons') {
                onModuleChange('horizons')
              }
              onViewChange(view.id)
            }}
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
            onClick={() => {
              setCurationTab(item.id as 'pinned' | 'favorites' | 'boards')
              setShowCuration(true)
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      
      <div className="sidebar-section">
        <button
          className="sidebar-item settings-btn"
          onClick={() => setShowSettings(true)}
        >
          <SettingsIcon /> 设置
        </button>
      </div>
      
      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
      />
    </div>
  )
}