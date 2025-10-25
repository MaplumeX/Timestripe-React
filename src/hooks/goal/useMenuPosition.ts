/**
 * Hook：useMenuPosition / useColorPickerPosition
 * 职责：基于触发器元素与视口边界计算下拉菜单与颜色子面板的固定定位坐标。
 * 设计：
 * - 边界回避：检测左右/上下越界并自动反向布局，支持偏移；
 * - 生命周期：菜单打开时监听窗口 resize 并重算；
 * - 分离策略：颜色面板采用固定宽高与垂直居中于触发器；
 * 返回：
 * - position 坐标与 recalculate 计算器。
 */
import { useState, useEffect, useCallback, RefObject } from 'react'

/**
 * useMenuPosition 入参
 * @property isOpen 菜单是否展示
 * @property triggerRef 触发按钮 ref
 * @property menuWidth 菜单宽度（默认 160）
 * @property menuHeight 菜单高度（默认 200）
 * @property offset 触发器与菜单的像素间距（默认 4）
 */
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
    
    let left = buttonRect.right + offset
    let top = buttonRect.top
    
    if (left + menuWidth > viewportWidth) {
      left = buttonRect.left - menuWidth - offset
    }
    
    if (top + menuHeight > viewportHeight) {
      top = buttonRect.bottom - menuHeight
    }
    
    if (left < 0) {
      left = offset
    }
    
    if (top < 0) {
      top = offset
    }
    
    setPosition({ top, left })
  }, [isOpen, triggerRef, menuWidth, menuHeight, offset])

  useEffect(() => {
    calculatePosition()
  }, [calculatePosition])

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

/**
 * useColorPickerPosition 入参
 * @property isOpen 子菜单是否展示
 * @property triggerRef 颜色触发按钮 ref
 * @property parentMenuOpen 父级菜单是否打开（关闭时不计算位置）
 */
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
    const offset = 0
    
    const buttonCenterY = buttonRect.top + buttonRect.height / 2
    
    let left = buttonRect.right + offset
    let top = buttonCenterY - pickerHeight / 2
    
    if (left + pickerWidth > viewportWidth) {
      left = buttonRect.left - pickerWidth - offset
    }
    
    if (top + pickerHeight > viewportHeight) {
      top = viewportHeight - pickerHeight - offset
    }
    
    if (top < offset) {
      top = offset
    }
    
    if (left < offset) {
      left = offset
    }
    
    setPosition({ top, left })
  }, [isOpen, parentMenuOpen, triggerRef])

  useEffect(() => {
    calculateColorPickerPosition()
  }, [calculateColorPickerPosition])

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
