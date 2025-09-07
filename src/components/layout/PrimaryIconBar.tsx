import React from 'react'
import { ActiveModule } from '../../types'
import { HorizonsIcon, CalendarIcon, ProgressIcon, WorkspaceIcon } from '../icons'

interface PrimaryIconBarProps {
  activeModule: ActiveModule
  onModuleChange: (module: ActiveModule) => void
}

export const PrimaryIconBar: React.FC<PrimaryIconBarProps> = ({ 
  activeModule, 
  onModuleChange 
}) => {
  const modules = [
    { id: 'horizons' as const, icon: HorizonsIcon, label: 'Horizons' },
    { id: 'calendar' as const, icon: CalendarIcon, label: 'Calendar' },
    { id: 'progress' as const, icon: ProgressIcon, label: 'Progress' },
    { id: 'workspace' as const, icon: WorkspaceIcon, label: 'Workspace' }
  ]

  return (
    <div className="primary-icon-bar">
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
              color={activeModule === module.id ? '#ff8c00' : '#6b7280'}
            />
          </button>
        )
      })}
    </div>
  )
}