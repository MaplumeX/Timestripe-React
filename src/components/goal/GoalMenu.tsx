/**
 * 组件：GoalMenu
 * 职责：目标行项的更多操作菜单（编辑、添加子目标、颜色子菜单、删除），并以 Portal 方式定位到视口。
 * 设计：
 * - 定位：useMenuPosition 结合触发器元素尺寸/视口边界计算下拉位置；
 * - 分层：createPortal 渲染到 document.body，避免父容器 overflow 限制；
 * - 子菜单：嵌入 GoalColorPicker，触发器与子菜单间指针移动具备“桥接”以防误关闭；
 * - 可及性：role="menu"/"menuitem" 与 aria 属性标注。
 * 关键交互：
 * - 任一操作执行后自动关闭菜单；颜色选择后回调上抛；
 * 性能：
 * - React.memo 包裹，useCallback 绑定稳定处理器，减少重渲染。
 */
import React, { useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useMenuPosition } from '../../hooks/goal/useMenuPosition'
import { GoalColorPicker } from './GoalColorPicker'
import { MoreIcon, DeleteIcon, ColorIcon, AddIcon, CollapseIcon, EditIcon } from '../icons'

/**
 * GoalMenu 组件入参
 * @property isOpen 菜单是否打开
 * @property onToggle 切换菜单开关
 * @property onClose 关闭菜单
 * @property onEdit 进入编辑回调
 * @property onAddSubGoal 添加子目标回调
 * @property onDelete 删除目标回调
 * @property showColorPicker 颜色子菜单是否可见
 * @property onShowColorPicker 显示颜色子菜单
 * @property onHideColorPicker 隐藏颜色子菜单
 * @property currentBackgroundColor 当前背景色（用于高亮已选）
 * @property onColorChange 颜色选中回调
 */
interface GoalMenuProps {
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
  onEdit: () => void
  onAddSubGoal: () => void
  onDelete: () => void
  
  showColorPicker: boolean
  onShowColorPicker: () => void
  onHideColorPicker: () => void
  currentBackgroundColor?: string
  onColorChange: (color: string) => void
}

export const GoalMenu: React.FC<GoalMenuProps> = React.memo(({
  isOpen,
  onToggle,
  onClose,
  onEdit,
  onAddSubGoal,
  onDelete,
  showColorPicker,
  onShowColorPicker,
  onHideColorPicker,
  currentBackgroundColor,
  onColorChange
}) => {
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const colorPickerButtonRef = useRef<HTMLButtonElement>(null)

  const { position } = useMenuPosition({
    isOpen,
    triggerRef: menuButtonRef as React.RefObject<HTMLElement>,
    menuWidth: 160,
    menuHeight: 200
  })

  const handleEdit = useCallback(() => {
    onEdit()
    onClose()
  }, [onEdit, onClose])

  const handleAddSubGoal = useCallback(() => {
    onAddSubGoal()
    onClose()
  }, [onAddSubGoal, onClose])

  const handleDelete = useCallback(() => {
    onDelete()
    onClose()
  }, [onDelete, onClose])
  const handleColorChange = useCallback((color: string) => {
    onColorChange(color)
    onClose()
  }, [onColorChange, onClose])
  const handleColorTriggerEnter = useCallback(() => {
    onShowColorPicker()
  }, [onShowColorPicker])

  const handleColorTriggerLeave = useCallback((e: React.PointerEvent) => {
    const related = e.relatedTarget as Node | null
    const movingToPicker = related instanceof Element && !!related.closest('.color-picker-dropdown')
    if (movingToPicker) return
    onHideColorPicker()
  }, [onHideColorPicker])

  return (
    <div className="c-goal-menu">
      <button 
        ref={menuButtonRef}
        onClick={onToggle}
        className="c-goal-menu__trigger"
        title="More options"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <MoreIcon />
      </button>
      
      {isOpen && createPortal(
        <div
          className="c-goal-menu__dropdown"
          style={{
            position: 'fixed',
            top: `${position.top}px`,
            left: `${position.left}px`
          }}
          role="menu"
        >
          <button 
            onClick={handleEdit}
            className="c-goal-menu__item"
            type="button"
            role="menuitem"
          >
            <EditIcon /> Edit
          </button>

          <button
            onClick={handleAddSubGoal}
            className="c-goal-menu__item"
            type="button"
            role="menuitem"
          >
            <AddIcon /> Add SubGoal
          </button>

          <button 
            ref={colorPickerButtonRef}
            data-role="color-trigger"
            onPointerEnter={handleColorTriggerEnter}
            onClick={handleColorTriggerEnter}
            onPointerLeave={handleColorTriggerLeave}
            className="c-goal-menu__item"
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={showColorPicker}
          >
            <span className="c-goal-menu__item-text"><ColorIcon /> Color</span>
            <span className="c-goal-menu__item-arrow"><CollapseIcon /></span>
          </button>

          <GoalColorPicker
            isVisible={showColorPicker}
            isMenuOpen={isOpen}
            triggerRef={colorPickerButtonRef as React.RefObject<HTMLButtonElement>}
            currentColor={currentBackgroundColor}
            onColorChange={handleColorChange}
            onMouseEnter={onShowColorPicker}
            onMouseLeave={onHideColorPicker}
          />

          <button 
            onClick={handleDelete}
            className="c-goal-menu__item c-goal-menu__item--delete"
            type="button"
            role="menuitem"
          >
            <DeleteIcon /> Delete
          </button>
        </div>,
        document.body
      )}
    </div>
  )
})

GoalMenu.displayName = 'GoalMenu'
