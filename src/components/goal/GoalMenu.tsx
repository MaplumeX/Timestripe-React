import React, { useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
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
