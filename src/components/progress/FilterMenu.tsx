import React, { useState, useRef, useEffect } from 'react'

interface FilterMenuProps {
  selectedTypes: Array<'all' | 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'>
  onTypeChange: (types: Array<'all' | 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'>) => void
}

export const FilterMenu: React.FC<FilterMenuProps> = ({ selectedTypes, onTypeChange }) => {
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

  const getSelectedLabel = () => {
    if (selectedTypes.includes('all') || selectedTypes.length === 0) {
      return '全部活动'
    }
    if (selectedTypes.length === 1) {
      const option = filterOptions.find(opt => opt.value === selectedTypes[0])
      return option?.label || '多选'
    }
    return `${selectedTypes.length} 项已选`
  }

  return (
    <div className="filter-menu" ref={menuRef}>
      <button 
        className="filter-menu-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="filter-icon">📋</span>
        <span className="filter-label">{getSelectedLabel()}</span>
        <span className={`filter-arrow ${isOpen ? 'open' : ''}`}>▼</span>
      </button>
      
      {isOpen && (
        <div className="filter-menu-dropdown">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              className={`filter-menu-item ${selectedTypes.includes(option.value) ? 'active' : ''}`}
              onClick={() => {
                const isSelected = selectedTypes.includes(option.value)
                let newSelectedTypes: Array<'all' | 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'>
                
                if (option.value === 'all') {
                  // 如果选择"全部"，则只选中"全部"
                  newSelectedTypes = isSelected ? [] : ['all']
                } else {
                  // 如果选择具体类型，则移除"全部"并切换当前类型
                  const otherTypes = selectedTypes.filter(type => type !== 'all')
                  if (isSelected) {
                    newSelectedTypes = otherTypes.filter(type => type !== option.value)
                    // 如果没有选中的类型，默认选择"全部"
                    if (newSelectedTypes.length === 0) {
                      newSelectedTypes = ['all']
                    }
                  } else {
                    newSelectedTypes = [...otherTypes, option.value]
                  }
                }
                
                onTypeChange(newSelectedTypes)
              }}
            >
              <span className="item-checkbox">
                <span className={`checkbox-icon ${selectedTypes.includes(option.value) ? 'checked' : ''}`}>
                  {selectedTypes.includes(option.value) && '✓'}
                </span>
              </span>
              <span className="item-icon">{option.icon}</span>
              <span className="item-label">{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}