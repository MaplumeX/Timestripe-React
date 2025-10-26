/**
 * 组件：FilterMenu
 * 职责：提供活动类型多选过滤（含全选 'all' 逻辑）。
 * 设计：
 * - 选项：基于固定的活动类型集合渲染；支持图标与勾选态。
 * - 交互：'all' 与具体类型互斥；外部点击关闭浮层。
 * - 可访问性：按钮与标签简洁明了，便于屏幕阅读。
 */
import React, { useState, useRef, useEffect } from 'react'
import { AdjustIcon, AddIcon, DeleteIcon, EditIcon, CheckIcon, ListIcon } from '../icons'

type ActivityType = 'all' | 'goal_created' | 'goal_completed' | 'goal_deleted' | 'goal_updated'

/**
 * FilterMenu 组件入参
 * @property selectedTypes 当前已选活动类型数组
 * @property onTypeChange 选中集合变更回调
 */
interface FilterMenuProps {
  selectedTypes: ActivityType[]
  onTypeChange: (types: ActivityType[]) => void
}

export const FilterMenu: React.FC<FilterMenuProps> = ({ selectedTypes, onTypeChange }) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // 行为：点击组件外关闭菜单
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

  // UI：每种类型对应的图标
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

  // UI：触发器显示的选中标签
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
                  newSelectedTypes = isSelected ? [] : ['all']
                } else {
                  const otherTypes = selectedTypes.filter(type => type !== 'all')
                  if (isSelected) {
                    newSelectedTypes = otherTypes.filter(type => type !== option.value)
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
