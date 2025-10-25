/**
 * 组件：GoalColorPicker
 * 职责：目标背景色选择下拉面板，承载预设色与“默认”选项，配合父级菜单进行联动显示。
 * 设计：
 * - 定位：useColorPickerPosition 基于触发器与父菜单状态计算坐标；
 * - 选项：基于 TONE_COLORS 渲染预设色，包含“默认（无色）”；
 * - 交互：触发器与面板之间的指针移动具备桥接，防止误触导致收起；
 * - 可及性：aria-label 标注选项信息。
 * 性能：
 * - React.memo 包裹，isVisible 为 false 时返回 null；
 */
import React from 'react'
import { useColorPickerPosition } from '../../hooks/goal/useMenuPosition'
import { TONE_COLORS, ToneId } from '../../utils/colors'

/**
 * GoalColorPicker 组件入参
 * @property isVisible 是否可见
 * @property isMenuOpen 父级菜单是否打开（用于定位稳定性）
 * @property triggerRef 触发按钮的 ref
 * @property currentColor 当前已选颜色（用于高亮）
 * @property onColorChange 颜色选中回调
 * @property onMouseEnter 鼠标进入回调（用于保持子菜单开启）
 * @property onMouseLeave 鼠标离开回调（用于协调关闭时机）
 */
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
