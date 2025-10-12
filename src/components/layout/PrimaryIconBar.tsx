import React, { useState } from 'react'
import { ActiveModule } from '../../types'
import { HorizonsIcon, CalendarIcon, ProgressIcon, WorkspaceIcon, InsightIcon, SettingsIcon, MoreIcon } from '../icons'
import { useSync } from '../../contexts/SyncContext'
import { useSettings } from '../../contexts/SettingsContext'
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
  const { status, syncNow } = useSync()
  const { syncEnabled } = useSettings()
  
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
                color={activeModule === module.id ? '#000000ff' : '#6b7280'}
              />
            </button>
          )
        })}
      </div>
      
      <div className="bottom-actions">
        <button
          className="icon-button"
          onClick={syncNow}
          title={syncEnabled ? (status === 'syncing' ? '同步中…' : '手动同步') : '同步未启用'}
          disabled={!syncEnabled || status === 'syncing'}
        >
          <MoreIcon color={status === 'error' ? '#ef4444' : status === 'syncing' ? '#3b82f6' : '#6b7280'} />
        </button>
        <button
          className="icon-button settings-btn"
          onClick={() => setShowSettings(true)}
          title="设置"
        >
          <SettingsIcon color="#6b7280" />
        </button>
      </div>
      
      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
      />
    </div>
  )
}
