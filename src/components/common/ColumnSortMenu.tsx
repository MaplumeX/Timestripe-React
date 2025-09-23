import React, { useState, useCallback, useRef, useEffect } from 'react'
import { SortType, SortDirection, getSortTypeDisplayName } from '../../utils/taskSorting'
import { getSortPreviewText } from '../../utils/sortPreviewTexts'
import './ColumnSortMenu.css'

interface ColumnSortMenuProps {
  currentSort: SortType
  currentDirection: SortDirection
  onSortChange: (sortType: SortType, direction: SortDirection) => void
  disabled?: boolean
  className?: string
  compact?: boolean  // 紧凑模式，用于小空间显示
}

export const ColumnSortMenu: React.FC<ColumnSortMenuProps> = ({
  currentSort,
  currentDirection,
  onSortChange,
  disabled = false,
  className = '',
  compact = false
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)

  const sortOptions: Array<{ value: SortType; label: string }> = [
    { value: 'createdAt', label: '创建时间' },
    { value: 'updatedAt', label: '修改时间' },
    { value: 'alphabetical', label: '字母序' },
    { value: 'backgroundColor', label: '背景颜色' },
    { value: 'custom', label: '自定义排序' }
  ]

  // 智能菜单定位计算
  const calculatePosition = useCallback((triggerRect: DOMRect) => {
    const menuWidth = compact ? 160 : 200
    const menuHeight = compact ? 240 : 280
    const viewport = { width: window.innerWidth, height: window.innerHeight }
    
    let top = triggerRect.bottom + 4
    let left = triggerRect.left
    
    // 防止右侧溢出
    if (left + menuWidth > viewport.width) {
      left = triggerRect.right - menuWidth
    }
    
    // 防止底部溢出
    if (top + menuHeight > viewport.height) {
      top = triggerRect.top - menuHeight - 4
    }
    
    setMenuPosition({ top, left })
  }, [compact])

  // 菜单开关控制
  const toggleMenu = useCallback(() => {
    if (!isOpen && triggerRef.current) {
      calculatePosition(triggerRef.current.getBoundingClientRect())
    }
    setIsOpen(!isOpen)
  }, [isOpen, calculatePosition])

  // 关闭菜单
  const closeMenu = useCallback(() => {
    setIsOpen(false)
  }, [])

  // 排序类型变更
  const handleSortTypeChange = useCallback((sortType: SortType) => {
    onSortChange(sortType, currentDirection)
    closeMenu()
  }, [onSortChange, currentDirection, closeMenu])

  // 排序方向变更
  const handleDirectionChange = useCallback((direction: SortDirection) => {
    // 始终更新状态显示，但对自定义排序不触发实际排序
    onSortChange(currentSort, direction)
    // 不关闭菜单，允许连续切换方向
  }, [onSortChange, currentSort])

  // 获取排序预览文本（使用外部工具函数）
  // const getSortPreviewText = useCallback((sortType: SortType, direction: SortDirection) => {
  //   // 已移到 utils/sortPreviewTexts.ts
  // }, [])

  // 点击外部关闭
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (isOpen && triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        const dropdown = document.querySelector('.sort-dropdown')
        if (dropdown && !dropdown.contains(e.target as Node)) {
          closeMenu()
        }
      }
    }
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, closeMenu])

  // 键盘导航
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return
      
      switch (e.key) {
        case 'Escape':
          closeMenu()
          break
      }
    }
    
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, closeMenu])

  return (
    <div className={`column-sort-menu ${compact ? 'compact' : ''} ${className}`}>
      <button
        ref={triggerRef}
        onClick={toggleMenu}
        disabled={disabled}
        className={`sort-menu-trigger ${compact ? 'compact' : ''}`}
        title={`当前排序: ${getSortTypeDisplayName(currentSort)} ${currentDirection === 'asc' ? '升序' : '降序'}`}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <span className="sort-dots">⋯</span>
      </button>
      
      {isOpen && (
        <div 
          className={`sort-dropdown ${compact ? 'compact' : ''} ${className}`}
          style={{
            position: 'fixed',
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
            zIndex: className?.includes('goals-panel-sort') ? 99999 : 1000
          }}
          role="menu"
        >
          <div className="sort-types-section">
            <div className="section-title">排序方式</div>
            {sortOptions.map(option => (
              <button
                key={option.value}
                onClick={() => handleSortTypeChange(option.value)}
                className={`sort-option ${currentSort === option.value ? 'active' : ''}`}
                type="button"
                role="menuitem"
              >
                <div className="option-name">{option.label}</div>
                {!compact && (
                  <div className="option-preview">
                    {getSortPreviewText(option.value, currentDirection)}
                  </div>
                )}
              </button>
            ))}
          </div>
          
          <div className="sort-direction-section">
            <div className="section-title">排序方向</div>
            <div className="direction-controls">
              <button 
                onClick={() => handleDirectionChange('asc')}
                className={`direction-btn ${currentDirection === 'asc' ? 'active' : ''}`}
                type="button"
                role="menuitem"
              >
                ↑ 升序
              </button>
              <button 
                onClick={() => handleDirectionChange('desc')}
                className={`direction-btn ${currentDirection === 'desc' ? 'active' : ''}`}
                type="button"
                role="menuitem"
              >
                ↓ 降序
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}