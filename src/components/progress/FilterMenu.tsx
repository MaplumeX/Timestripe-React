import React, { useState, useRef, useEffect } from 'react'
import { AdjustIcon, AddIcon, DeleteIcon, EditIcon, CheckIcon, ListIcon } from '../icons'

type ActivityType = 'all' | 'goal_created' | 'goal_completed' | 'goal_deleted' | 'goal_updated'

interface FilterMenuProps {
  selectedTypes: ActivityType[]
  onTypeChange: (types: ActivityType[]) => void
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
    { value: 'all' as ActivityType, label: '全部活动' },
    { value: 'goal_created' as ActivityType, label: '创建目标' },
    { value: 'goal_completed' as ActivityType, label: '完成目标' },
    { value: 'goal_deleted' as ActivityType, label: '删除目标' },
    { value: 'goal_updated' as ActivityType, label: '更新目标' }
  ]

  const renderTypeIcon = (value: ActivityType) => {
    const size = 14
    switch (value) {
      case 'all':
        return <ListIcon size={size} />
      case 'goal_created':
        return <AddIcon size={size} />
      case 'goal_completed':
        return <CheckIcon size={size} />
      case 'goal_deleted':
        return <DeleteIcon size={size} />
      case 'goal_updated':
        return <EditIcon size={size} />
      default:
        return null
    }
  }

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
        <span className="filter-icon"><AdjustIcon size={16} /></span>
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
                let newSelectedTypes: ActivityType[]
                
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
              <span className="item-icon">{renderTypeIcon(option.value)}</span>
              <span className="item-label">{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
