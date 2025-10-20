import React from 'react'
import { useColorPickerPosition } from '../../hooks/goal/useMenuPosition'
import { TONE_COLORS, ToneId } from '../../utils/colors'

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

  const handlePointerLeave: React.PointerEventHandler<HTMLDivElement> = (e) => {
    // 如果从面板移向 Color 触发器，不视为离开，保持打开
    const related = e.relatedTarget as Node | null
    const movingToTrigger = related instanceof Element && !!related.closest('[data-role="color-trigger"]')
    if (movingToTrigger) {
      onMouseEnter()
      return
    }
    onMouseLeave()
  }

  return (
    <div 
      className="color-picker-dropdown"
      style={{
        position: 'fixed',
        top: `${position.top}px`,
        left: `${position.left}px`
      }}
      onPointerEnter={onMouseEnter}
      onPointerLeave={handlePointerLeave}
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
          const SWATCH_BG: Record<ToneId, string> = {
            yellow: '#ecce32',
            blue: '#278dea',
            red: '#df496d',
            green: '#92ce14',
            orange: '#f2713a',
            purple: '#6f47a3'
          }
          const SWATCH_FG: Record<ToneId, string> = {
            // 亮色用深色字，偏深/饱和的用白字
            yellow: '#000000',
            green: '#000000',
            orange: '#000000',
            blue: '#ffffff',
            red: '#ffffff',
            purple: '#ffffff'
          }
          const selected = currentColor === id
          return (
            <button
              key={id}
              onClick={() => handleColorClick(id)}
              className={`color-option ${selected ? 'selected' : ''}`}
              style={{ backgroundColor: SWATCH_BG[id], color: SWATCH_FG[id] }}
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
