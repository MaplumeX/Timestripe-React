import React, { useState, useRef, useEffect } from 'react'

interface FilterMenuProps {
  selectedType: 'all' | 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'
  onTypeChange: (type: 'all' | 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated') => void
}

export const FilterMenu: React.FC<FilterMenuProps> = ({ selectedType, onTypeChange }) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filterOptions = [
    { value: 'all', label: '全部活动', icon: '📋' },
    { value: 'task_created', label: '创建任务', icon: '➕' },
    { value: 'task_completed', label: '完成任务', icon: '✅' },
    { value: 'task_deleted', label: '删除任务', icon: '🗑️' },
    { value: 'task_updated', label: '更新任务', icon: '✏️' }
  ]

  const selectedOption = filterOptions.find(option => option.value === selectedType)

  return (
    <div className="filter-menu" ref={menuRef}>
      <button 
        className="filter-menu-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="filter-icon">{selectedOption?.icon}</span>
        <span className="filter-label">{selectedOption?.label}</span>
        <span className={`filter-arrow ${isOpen ? 'open' : ''}`}>▼</span>
      </button>
      
      {isOpen && (
        <div className="filter-menu-dropdown">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              className={`filter-menu-item ${selectedType === option.value ? 'active' : ''}`}
              onClick={() => {
                onTypeChange(option.value as any)
                setIsOpen(false)
              }}
            >
              <span className="item-icon">{option.icon}</span>
              <span className="item-label">{option.label}</span>
              {selectedType === option.value && <span className="item-check">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}