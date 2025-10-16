import React from 'react'
import { useColorPickerPosition } from '../../hooks/goal/useMenuPosition'
import { useSettings } from '../../contexts/SettingsContext'
import { TONE_COLORS, getTonePair } from '../../utils/colors'

interface GoalColorPickerProps {
  isVisible: boolean
  isMenuOpen: boolean
  triggerRef: React.RefObject<HTMLButtonElement>
  currentColor?: string
  onColorChange: (color: string) => void
  onMouseEnter: () => void
  onMouseLeave: () => void
}

// 使用 7 个颜色：默认 + 6 个 tone 颜色（红/紫/绿/橙/黄/蓝）
const DEFAULT_OPTION = { id: 'default', name: '默认' } as const

export const GoalColorPicker: React.FC<GoalColorPickerProps> = React.memo(({
  isVisible,
  isMenuOpen,
  triggerRef,
  currentColor,
  onColorChange,
  onMouseEnter,
  onMouseLeave
}) => {
  const { currentTheme } = useSettings()
  const { position } = useColorPickerPosition({
    isOpen: isVisible,
    triggerRef,
    parentMenuOpen: isMenuOpen
  })

  const handleColorClick = (value: string) => {
    onColorChange(value)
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
        {/* 默认选项 */}
        <button
          key={DEFAULT_OPTION.id}
          onClick={() => handleColorClick('')}
          className={`color-option ${!currentColor ? 'selected' : ''}`}
          style={{
            backgroundColor: 'transparent',
            borderStyle: 'dashed'
          }}
          title={DEFAULT_OPTION.name}
          type="button"
          aria-label={`选择颜色: ${DEFAULT_OPTION.name}`}
        >
          {!currentColor && '✓'}
        </button>

        {/* 六个 tone 颜色 */}
        {TONE_COLORS.map(({ id, name }) => {
          const pair = getTonePair(id, currentTheme)
          const selected = currentColor === id
          return (
            <button
              key={id}
              onClick={() => handleColorClick(id)}
              className={`color-option ${selected ? 'selected' : ''}`}
              style={{ backgroundColor: pair.bg, color: pair.fg }}
              title={name}
              type="button"
              aria-label={`选择颜色: ${name}`}
            >
              {selected && '✓'}
            </button>
          )
        })}
      </div>
    </div>
  )
})

GoalColorPicker.displayName = 'GoalColorPicker'
