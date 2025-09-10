import React, { useState } from 'react'
import { useSettings, ThemeMode } from '../../contexts/SettingsContext'

interface ThemeToggleProps {
  className?: string
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { themeMode, setThemeMode, currentTheme } = useSettings()
  const [isOpen, setIsOpen] = useState(false)

  const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
    { value: 'light', label: '浅色模式', icon: '☀️' },
    { value: 'dark', label: '深色模式', icon: '🌙' },
    { value: 'system', label: '跟随系统', icon: '💻' }
  ]

  const currentOption = themeOptions.find(option => option.value === themeMode) || themeOptions[2]

  const handleThemeChange = (newTheme: ThemeMode) => {
    setThemeMode(newTheme)
    setIsOpen(false)
  }

  return (
    <div className={`theme-toggle ${className}`}>
      <button
        className="theme-toggle-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="切换主题"
      >
        <span className="theme-icon">{currentOption.icon}</span>
        <span className="theme-label">{currentOption.label}</span>
        <span className={`theme-arrow ${isOpen ? 'open' : ''}`}>▼</span>
      </button>
      
      {isOpen && (
        <>
          <div 
            className="theme-toggle-overlay" 
            onClick={() => setIsOpen(false)}
          />
          <div className="theme-toggle-dropdown">
            {themeOptions.map(option => (
              <button
                key={option.value}
                className={`theme-option ${themeMode === option.value ? 'active' : ''}`}
                onClick={() => handleThemeChange(option.value)}
              >
                <span className="option-icon">{option.icon}</span>
                <span className="option-label">{option.label}</span>
                {themeMode === option.value && (
                  <span className="option-check">✓</span>
                )}
                {option.value === 'system' && (
                  <span className="system-hint">
                    (当前: {currentTheme === 'dark' ? '深色' : '浅色'})
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}