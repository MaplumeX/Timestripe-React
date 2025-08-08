import React from 'react'
import { ActiveModule } from '../../types'

interface PrimaryIconBarProps {
  activeModule: ActiveModule
  onModuleChange: (module: ActiveModule) => void
}

export const PrimaryIconBar: React.FC<PrimaryIconBarProps> = ({ 
  activeModule, 
  onModuleChange 
}) => {
  const modules = [
    { id: 'horizons' as const, icon: '🧭', label: 'Horizons' },
    { id: 'calendar' as const, icon: '📅', label: 'Calendar' },
    { id: 'progress' as const, icon: '📊', label: 'Progress' }
  ]

  return (
    <div className="primary-icon-bar">
      {modules.map((module) => (
        <button
          key={module.id}
          className={`icon-button ${activeModule === module.id ? 'active' : ''}`}
          onClick={() => onModuleChange(module.id)}
          title={module.label}
        >
          <span style={{ fontSize: '18px' }}>{module.icon}</span>
        </button>
      ))}
    </div>
  )
}