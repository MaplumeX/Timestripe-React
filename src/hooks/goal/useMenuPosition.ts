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
