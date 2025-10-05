import React, { useRef, useCallback } from 'react'
import { useMenuPosition } from '../../hooks/goal/useMenuPosition'
import { GoalColorPicker } from './GoalColorPicker'
import { MoreIcon, DeleteIcon, ColorIcon, AddIcon, CollapseIcon, EditIcon } from '../icons'

interface GoalMenuProps {
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
  onEdit: () => void
  onAddSubGoal: () => void
  onDelete: () => void
  
  // 颜色选择器相关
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

  // 处理菜单项点击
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

  // 处理颜色变化
  const handleColorChange = useCallback((color: string) => {
    onColorChange(color)
    onClose()
  }, [onColorChange, onClose])

  return (
    <div className="goal-menu">
      <button 
        ref={menuButtonRef}
        onClick={onToggle}
        className="goal-menu-btn"
        title="More options"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <MoreIcon />
      </button>
      
      {isOpen && (
        <div 
          className="goal-menu-dropdown"
          style={{
            position: 'fixed',
            top: `${position.top}px`,
            left: `${position.left}px`,
            zIndex: 999
          }}
          role="menu"
        >
          <button 
            onClick={handleEdit}
            className="menu-item"
            type="button"
            role="menuitem"
          >
            <EditIcon /> Edit
          </button>
          
          <button
            onClick={handleAddSubGoal}
            className="menu-item"
            type="button"
            role="menuitem"
          >
            <AddIcon /> Add SubGoal
          </button>
          
          <button 
            ref={colorPickerButtonRef}
            onMouseEnter={onShowColorPicker}
            onMouseLeave={onHideColorPicker}
            className="menu-item"
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={showColorPicker}
          >
            <span className="menu-item-text"><ColorIcon /> Color</span>
            <span className="menu-item-arrow"><CollapseIcon /></span>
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
            className="menu-item delete"
            type="button"
            role="menuitem"
          >
            <DeleteIcon /> Delete
          </button>
        </div>
      )}
    </div>
  )
})

GoalMenu.displayName = 'GoalMenu'