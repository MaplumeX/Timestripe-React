import React from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

interface SortableTaskItemProps {
  children: React.ReactNode
  id: string
  disabled?: boolean
}

export const SortableTaskItem: React.FC<SortableTaskItemProps> = ({ 
  children, 
  id, 
  disabled = false 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ 
    id,
    disabled,
    // 添加激活约束，避免意外拖拽
    activationConstraint: {
      distance: 8, // 需要拖拽8px才激活
    }
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // 智能事件过滤：检查是否应该禁用拖拽
  const shouldDisableDrag = (event: React.MouseEvent | React.TouchEvent | React.PointerEvent) => {
    const target = event.target as HTMLElement
    
    // 只允许在拖拽句柄上进行拖拽
    const allowedDragSelectors = [
      '.drag-handle',             // 专用拖拽句柄
    ]
    
    // 检查是否点击在拖拽句柄上
    for (const selector of allowedDragSelectors) {
      if (target.matches?.(selector) || target.closest?.(selector)) {
        return false // 允许拖拽
      }
    }
    
    // 其他所有区域都禁用拖拽
    return true
  }

  // 创建过滤后的事件监听器
  const filteredListeners = disabled ? {} : {
    onPointerDown: (event: React.PointerEvent) => {
      if (shouldDisableDrag(event)) {
        return
      }
      listeners?.onPointerDown?.(event)
    },
    onMouseDown: (event: React.MouseEvent) => {
      if (shouldDisableDrag(event)) {
        return
      }
      listeners?.onMouseDown?.(event)
    },
    onTouchStart: (event: React.TouchEvent) => {
      if (shouldDisableDrag(event)) {
        return
      }
      listeners?.onTouchStart?.(event)
    }
  }

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes}
      {...filteredListeners}
      className={`sortable-task-item ${isDragging ? 'dragging' : ''}`}
    >
      {children}
    </div>
  )
}