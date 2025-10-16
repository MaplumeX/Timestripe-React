import React, { useState } from 'react'
import { ActiveModule } from '../../types'
import { HorizonsIcon, CalendarIcon, ProgressIcon, WorkspaceIcon, InsightIcon, SettingsIcon } from '../icons'
import { SettingsModal } from '../common/SettingsModal'

interface PrimaryIconBarProps {
  activeModule: ActiveModule
  onModuleChange: (module: ActiveModule) => void
}

export const PrimaryIconBar: React.FC<PrimaryIconBarProps> = ({ 
  activeModule, 
  onModuleChange 
}) => {
  const [showSettings, setShowSettings] = useState(false)
  
  const modules = [
    { id: 'horizons' as const, icon: HorizonsIcon, label: 'Horizons' },
    { id: 'calendar' as const, icon: CalendarIcon, label: 'Calendar' },
    { id: 'progress' as const, icon: ProgressIcon, label: 'Progress' },
    { id: 'insights' as const, icon: InsightIcon, label: 'Insights' },
    { id: 'workspace' as const, icon: WorkspaceIcon, label: 'Workspace' }
  ]

  return (
    <div className="primary-icon-bar">
      <div className="main-modules">
        {modules.map((module) => {
          const IconComponent = module.icon
          return (
            <button
              key={module.id}
              className={`icon-button ${activeModule === module.id ? 'active' : ''}`}
              onClick={() => onModuleChange(module.id)}
              title={module.label}
            >
              <IconComponent 
                size={28}
                color={activeModule === module.id ? 'var(--text-primary)' : 'var(--text-secondary)'}
              />
              <span className="icon-label">{module.label}</span>
            </button>
          )
        })}
      </div>
      
      <div className="bottom-actions">
        <button
          className="icon-button settings-btn"
          onClick={() => setShowSettings(true)}
          title="设置"
        >
          <SettingsIcon size={28} color="var(--text-secondary)" />
          <span className="icon-label">设置</span>
        </button>
      </div>
      
      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
      />
    </div>
  )
}
