import React, { useEffect, useRef, useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { isCalendarGrid } from '../../utils/gridDetection'

interface SortableGoalItemProps {
  children: React.ReactNode
  id: string
  disabled?: boolean
}

export const SortableGoalItem: React.FC<SortableGoalItemProps> = ({ 
  children, 
  id, 
  disabled = false 
}) => {
  const nodeRef = useRef<HTMLDivElement>(null)
  const [isInCalendarGrid, setIsInCalendarGrid] = useState(false)
  // const [gridInfo, setGridInfo] = useState<ReturnType<typeof getGridPositionInfo> | null>(null)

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
    // ✅ 简化激活约束，类似Example项目
    // 移除距离限制，使用默认行为
  })

  // 检测Grid布局环境
  useEffect(() => {
    if (nodeRef.current) {
      const inCalendarGrid = isCalendarGrid(nodeRef.current)
      // const gridPositionInfo = getGridPositionInfo(nodeRef.current)
      
      setIsInCalendarGrid(inCalendarGrid)
      // setGridInfo(gridPositionInfo)
    }
  }, [])

  // 处理Grid布局的transform计算
  const getOptimizedStyle = () => {
    let transformStyle = CSS.Transform.toString(transform)
    
    // Calendar Grid特殊处理
    if (isInCalendarGrid && transform && isDragging) {
      // 保持原始的transform但调整Grid特定属性
      transformStyle = CSS.Transform.toString({
        ...transform,
        // 确保在Grid中保持正确的缩放
        scaleX: transform.scaleX || 1,
        scaleY: transform.scaleY || 1,
      })
    }
    
    return {
      transform: transformStyle,
      transition,
      opacity: isDragging ? 0 : 1,
      // Grid布局中保持位置属性
      ...(isInCalendarGrid && {
        position: 'relative' as const,
        zIndex: isDragging ? 1000 : 'auto'
      })
    }
  }

  // 合并ref
  const combinedRef = (node: HTMLDivElement) => {
    nodeRef.current = node
    setNodeRef(node)
  }

  // 智能事件过滤：检查是否应该禁用拖拽
  const shouldDisableDrag = (event: React.MouseEvent | React.TouchEvent | React.PointerEvent) => {
    const target = event.target as HTMLElement
    
    // 只允许在拖拽句柄上进行拖拽
    const allowedDragSelectors = [
      '.c-goal__drag-handle',             // 专用拖拽句柄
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
      ref={combinedRef} 
      style={getOptimizedStyle()} 
      {...attributes}
      {...filteredListeners}
      className={`c-sortable-goal ${isDragging ? 'c-sortable-goal--dragging' : ''} ${isInCalendarGrid ? 'c-sortable-goal--in-grid' : ''}`}
    >
      {children}
    </div>
  )
}
