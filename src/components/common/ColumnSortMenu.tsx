import React from 'react'
import { SortType, getSortTypeDisplayName } from '../../utils/taskSorting'
import './ColumnSortMenu.css'

interface ColumnSortMenuProps {
  currentSort: SortType
  onSortChange: (sortType: SortType) => void
  disabled?: boolean
  className?: string
}

export const ColumnSortMenu: React.FC<ColumnSortMenuProps> = ({
  currentSort,
  onSortChange,
  disabled = false,
  className = ''
}) => {
  const sortOptions: Array<{ value: SortType; label: string }> = [
    { value: 'createdAt', label: '创建时间' },
    { value: 'updatedAt', label: '修改时间' },
    { value: 'alphabetical', label: '字母序' },
    { value: 'backgroundColor', label: '背景颜色' },
    { value: 'custom', label: '自定义排序' }
  ]

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newSortType = event.target.value as SortType
    onSortChange(newSortType)
  }

  return (
    <div className={`column-sort-menu ${className}`}>
      <select
        value={currentSort}
        onChange={handleChange}
        disabled={disabled}
        className="sort-select"
        title={`当前排序: ${getSortTypeDisplayName(currentSort)}`}
      >
        {sortOptions.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div className="sort-indicator">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
          <path d="M6 8l-3-3h6l-3 3z" />
        </svg>
      </div>
    </div>
  )
}