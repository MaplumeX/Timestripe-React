import { useState, useEffect, useCallback, RefObject } from 'react'

interface Position {
  top: number
  left: number
}

interface UseMenuPositionOptions {
  isOpen: boolean
  triggerRef: RefObject<HTMLElement>
  menuWidth?: number
  menuHeight?: number
  offset?: number
}

export const useMenuPosition = ({
  isOpen,
  triggerRef,
  menuWidth = 160,
  menuHeight = 200,
  offset = 4
}: UseMenuPositionOptions) => {
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 })

  const calculatePosition = useCallback(() => {
    if (!isOpen || !triggerRef.current) return

    const buttonRect = triggerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    
    // 默认位置：按钮右下角
    let left = buttonRect.right + offset
    let top = buttonRect.top
    
    // 检查右边界溢出
    if (left + menuWidth > viewportWidth) {
      left = buttonRect.left - menuWidth - offset
    }
    
    // 检查下边界溢出
    if (top + menuHeight > viewportHeight) {
      top = buttonRect.bottom - menuHeight
    }
    
    // 确保不超出左边界
    if (left < 0) {
      left = offset
    }
    
    // 确保不超出上边界
    if (top < 0) {
      top = offset
    }
    
    setPosition({ top, left })
  }, [isOpen, triggerRef, menuWidth, menuHeight, offset])

  useEffect(() => {
    calculatePosition()
  }, [calculatePosition])

  // 监听窗口大小变化
  useEffect(() => {
    if (!isOpen) return

    const handleResize = () => calculatePosition()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [isOpen, calculatePosition])

  return {
    position,
    recalculate: calculatePosition
  }
}

// 专用于颜色选择器的hook
interface UseColorPickerPositionOptions {
  isOpen: boolean
  triggerRef: RefObject<HTMLElement>
  parentMenuOpen: boolean
}

export const useColorPickerPosition = ({
  isOpen,
  triggerRef,
  parentMenuOpen
}: UseColorPickerPositionOptions) => {
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 })

  const calculateColorPickerPosition = useCallback(() => {
    if (!isOpen || !parentMenuOpen || !triggerRef.current) return

    const buttonRect = triggerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    
    const pickerWidth = 200
    const pickerHeight = 180
    const offset = 0 // 消除与触发器之间的缝隙，减少误判离开
    
    // 计算按钮中心点
    const buttonCenterY = buttonRect.top + buttonRect.height / 2
    
    // 默认位置：颜色选择器左边界对齐按钮右边界，垂直居中对齐按钮中心
    let left = buttonRect.right + offset
    let top = buttonCenterY - pickerHeight / 2  // 垂直居中对齐
    
    // 检查右边界溢出 - 如果溢出，显示在按钮左侧
    if (left + pickerWidth > viewportWidth) {
      left = buttonRect.left - pickerWidth - offset
    }
    
    // 检查下边界溢出
    if (top + pickerHeight > viewportHeight) {
      top = viewportHeight - pickerHeight - offset
    }
    
    // 检查上边界溢出
    if (top < offset) {
      top = offset
    }
    
    // 确保不超出左边界
    if (left < offset) {
      left = offset
    }
    
    setPosition({ top, left })
  }, [isOpen, parentMenuOpen, triggerRef])

  useEffect(() => {
    calculateColorPickerPosition()
  }, [calculateColorPickerPosition])

  // 监听窗口大小变化
  useEffect(() => {
    if (!isOpen || !parentMenuOpen) return

    const handleResize = () => calculateColorPickerPosition()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [isOpen, parentMenuOpen, calculateColorPickerPosition])

  return {
    position,
    recalculate: calculateColorPickerPosition
  }
}
