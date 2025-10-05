import React from 'react'
import { useColorPickerPosition } from '../../hooks/goal/useMenuPosition'

interface GoalColorPickerProps {
  isVisible: boolean
  isMenuOpen: boolean
  triggerRef: React.RefObject<HTMLButtonElement>
  currentColor?: string
  onColorChange: (color: string) => void
  onMouseEnter: () => void
  onMouseLeave: () => void
}

const AVAILABLE_COLORS = [
  { value: '#ffffff', name: '默认白色' },
  { value: '#ffebee', name: '浅红' },
  { value: '#e8f5e8', name: '浅绿' },
  { value: '#e3f2fd', name: '浅蓝' },
  { value: '#fff3e0', name: '浅橙' },
  { value: '#f3e5f5', name: '浅紫' },
  { value: '#e0f2f1', name: '浅青' },
  { value: '#fff8e1', name: '浅黄' },
  { value: '#fce4ec', name: '浅粉' },
  { value: '#e8eaf6', name: '浅靛蓝' },
] as const

export const GoalColorPicker: React.FC<GoalColorPickerProps> = React.memo(({
  isVisible,
  isMenuOpen,
  triggerRef,
  currentColor,
  onColorChange,
  onMouseEnter,
  onMouseLeave
}) => {
  const { position } = useColorPickerPosition({
    isOpen: isVisible,
    triggerRef,
    parentMenuOpen: isMenuOpen
  })

  const handleColorClick = (color: string) => {
    onColorChange(color)
  }

  const handleResetColor = () => {
    onColorChange('')
  }

  if (!isVisible) return null

  return (
    <div 
      className="color-picker-dropdown"
      style={{
        position: 'fixed',
        top: `${position.top}px`,
        left: `${position.left}px`,
        zIndex: 1000
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="color-picker-title">选择背景颜色</div>
      
      <div className="color-grid">
        {AVAILABLE_COLORS.map(({ value, name }) => (
          <button
            key={value}
            onClick={() => handleColorClick(value)}
            className={`color-option ${currentColor === value ? 'selected' : ''}`}
            style={{ backgroundColor: value }}
            title={name}
            type="button"
            aria-label={`选择颜色: ${name}`}
          >
            {currentColor === value && '✓'}
          </button>
        ))}
      </div>
      
      <div className="color-picker-actions">
        <button
          onClick={handleResetColor}
          className="color-reset-btn"
          type="button"
        >
          重置为默认
        </button>
      </div>
    </div>
  )
})

GoalColorPicker.displayName = 'GoalColorPicker'