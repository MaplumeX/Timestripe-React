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

  if (!isVisible) return null

  const handlePointerLeave: React.PointerEventHandler<HTMLDivElement> = (e) => {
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
