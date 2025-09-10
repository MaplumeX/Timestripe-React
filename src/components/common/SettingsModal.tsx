import React from 'react'
import { useSettings, DateDisplayMode } from '../../contexts/SettingsContext'
import { ThemeToggle } from './ThemeToggle'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { dateDisplayMode, setDateDisplayMode } = useSettings()

  if (!isOpen) return null

  const handleModeChange = (mode: DateDisplayMode) => {
    setDateDisplayMode(mode)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>设置</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          <div className="setting-group">
            <h3>外观主题</h3>
            <div className="setting-options">
              <ThemeToggle />
            </div>
          </div>
          
          <div className="setting-group">
            <h3>日期显示模式</h3>
            <div className="setting-options">
              <label className="setting-option">
                <input
                  type="radio"
                  name="dateMode"
                  value="chinese"
                  checked={dateDisplayMode === 'chinese'}
                  onChange={() => handleModeChange('chinese')}
                />
                <span className="option-label">中文 (八月)</span>
              </label>
              <label className="setting-option">
                <input
                  type="radio"
                  name="dateMode"
                  value="english"
                  checked={dateDisplayMode === 'english'}
                  onChange={() => handleModeChange('english')}
                />
                <span className="option-label">English (August)</span>
              </label>
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            确定
          </button>
        </div>
      </div>
    </div>
  )
}
