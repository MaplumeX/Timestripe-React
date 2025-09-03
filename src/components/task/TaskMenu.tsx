import React, { useRef, useCallback } from 'react'
import { useMenuPosition } from '../../hooks/task/useMenuPosition'
import { TaskColorPicker } from './TaskColorPicker'
import { MoreIcon, DeleteIcon, ColorIcon, AddIcon, CollapseIcon, EditIcon } from '../icons'

interface TaskMenuProps {
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
  onEdit: () => void
  onAddSubTask: () => void
  onDelete: () => void
  
  // 颜色选择器相关
  showColorPicker: boolean
  onShowColorPicker: () => void
  onHideColorPicker: () => void
  currentBackgroundColor?: string
  onColorChange: (color: string) => void
}

export const TaskMenu: React.FC<TaskMenuProps> = React.memo(({
  isOpen,
  onToggle,
  onClose,
  onEdit,
  onAddSubTask,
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

  const handleAddSubTask = useCallback(() => {
    onAddSubTask()
    onClose()
  }, [onAddSubTask, onClose])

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
    <div className="task-menu">
      <button 
        ref={menuButtonRef}
        onClick={onToggle}
        className="task-menu-btn"
        title="More options"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <MoreIcon />
      </button>
      
      {isOpen && (
        <div 
          className="task-menu-dropdown"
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
            onClick={handleAddSubTask}
            className="menu-item"
            type="button"
            role="menuitem"
          >
            <AddIcon /> Add SubTask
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
          
          <TaskColorPicker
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

TaskMenu.displayName = 'TaskMenu'