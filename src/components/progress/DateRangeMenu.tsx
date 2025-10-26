/**
 * 组件：DateRangeMenu
 * 职责：提供预设与自定义日期范围选择，作为活动时间过滤入口。
 * 设计：
 * - 预设：通过 utils/dateFilters 提供的枚举生成候选项。
 * - 自定义：内置起止日期选择器，并回传标准化的 DateFilter。
 * - 交互：点击外部关闭；下拉浮层跟随触发按钮定位。
 * 性能：仅在打开时绑定滚动/resize 事件并计算定位。
 */
import React, { useState, useRef, useEffect } from 'react'
import { CalendarIcon, SettingsIcon } from '../icons'
import { DateFilter, DateFilterType, getDateFilterOptions, getDateRange, formatDateLabel } from '../../utils/dateFilters'
import { toDateKey } from '../../utils/dateKey'

/**
 * DateRangeMenu 组件入参
 * @property selectedFilter 当前选中的时间过滤器（含标签与起止日期）
 * @property onFilterChange 过滤器变更回调
 */
interface DateRangeMenuProps {
  selectedFilter: DateFilter
  onFilterChange: (filter: DateFilter) => void
}

export const DateRangeMenu: React.FC<DateRangeMenuProps> = ({ selectedFilter, onFilterChange }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [showCustomPicker, setShowCustomPicker] = useState(false)
  const [customStartDate, setCustomStartDate] = useState<Date | null>(null)
  const [customEndDate, setCustomEndDate] = useState<Date | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})

  // 行为：点击组件外部关闭下拉
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setShowCustomPicker(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filterOptions = getDateFilterOptions()

  // 行为：下拉浮层定位与窗口/容器变化响应
  useEffect(() => {
    const updateDropdownPosition = () => {
      if (!isOpen || !triggerRef.current) return
      const rect = triggerRef.current.getBoundingClientRect()
      const top = rect.bottom + 2
      const preferredLeft = rect.left
      const minWidth = 160
      const maxLeft = Math.max(0, Math.min(preferredLeft, window.innerWidth - minWidth - 8))
      setDropdownStyle({
        position: 'fixed',
        top,
        left: maxLeft,
        right: 'auto',
        zIndex: 1500,
        minWidth
      })
    }

    updateDropdownPosition()
    if (!isOpen) return
    const scrollContainer = menuRef.current?.closest('.progress-view') as HTMLElement | null
    scrollContainer?.addEventListener('scroll', updateDropdownPosition)
    window.addEventListener('resize', updateDropdownPosition)
    return () => {
      scrollContainer?.removeEventListener('scroll', updateDropdownPosition)
      window.removeEventListener('resize', updateDropdownPosition)
    }
  }, [isOpen])

  // 事件：选择预设过滤类型
  const handleFilterSelect = (filterType: DateFilterType) => {
    if (filterType === 'custom') {
      setShowCustomPicker(true)
      const now = new Date()
      const defaultStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      const defaultEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000)
      setCustomStartDate(defaultStart)
      setCustomEndDate(defaultEnd)
    } else {
      setShowCustomPicker(false)
      const dateRange = getDateRange(filterType)
      const newFilter: DateFilter = {
        type: filterType,
        startDate: dateRange.start,
        endDate: dateRange.end,
        label: formatDateLabel({ type: filterType, startDate: dateRange.start, endDate: dateRange.end, label: '' })
      }
      onFilterChange(newFilter)
      setIsOpen(false)
    }
  }

  // 事件：确认自定义日期范围
  const handleCustomDateConfirm = () => {
    if (customStartDate && customEndDate) {
      const start = new Date(Math.min(customStartDate.getTime(), customEndDate.getTime()))
      const end = new Date(Math.max(customStartDate.getTime(), customEndDate.getTime()))
      
      const newFilter: DateFilter = {
        type: 'custom',
        startDate: start,
        endDate: end,
        label: formatDateLabel({ type: 'custom', startDate: start, endDate: end, label: '' })
      }
      onFilterChange(newFilter)
      setShowCustomPicker(false)
      setIsOpen(false)
    }
  }

  // 事件：取消自定义日期
  const handleCustomDateCancel = () => {
    setShowCustomPicker(false)
    setCustomStartDate(null)
    setCustomEndDate(null)
  }

  // 工具：格式化日期供 <input type="date" /> 使用
  const formatDateForInput = (date: Date | null): string => {
    if (!date) return ''
    return toDateKey(date)
  }

  // 事件：日期输入变更
  const handleDateInputChange = (type: 'start' | 'end', value: string) => {
    const date = value ? new Date(value) : null
    if (type === 'start') {
      setCustomStartDate(date)
    } else {
      setCustomEndDate(date)
    }
  }

  return (
    <div className="date-range-menu" ref={menuRef}>
      <button 
        ref={triggerRef}
        className="date-range-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="date-range-icon"><CalendarIcon size={16} /></span>
        <span className="date-range-label">{selectedFilter.label}</span>
        <span className={`date-range-arrow ${isOpen ? 'open' : ''}`}>▼</span>
      </button>
      
      {isOpen && (
        <div className="date-range-dropdown" style={dropdownStyle}>
          {!showCustomPicker ? (
            <>
              {filterOptions.map((option) => (
                <button
                  key={option.type}
                  className={`date-range-item ${selectedFilter.type === option.type ? 'active' : ''}`}
                  onClick={() => handleFilterSelect(option.type)}
                >
                  <span className="item-icon">
                    {option.type === 'custom' ? <SettingsIcon size={14} /> : <CalendarIcon size={14} />}
                  </span>
                  <span className="item-label">{option.label}</span>
                  {selectedFilter.type === option.type && <span className="item-check">✓</span>}
                </button>
              ))}
            </>
          ) : (
            <div className="custom-date-picker">
              <div className="custom-date-header">
                <h4>选择日期范围</h4>
              </div>
              <div className="custom-date-content">
                <div className="date-input-group">
                  <label>开始日期</label>
                  <input
                    type="date"
                    value={formatDateForInput(customStartDate)}
                    onChange={(e) => handleDateInputChange('start', e.target.value)}
                    max={formatDateForInput(customEndDate)}
                  />
                </div>
                <div className="date-input-group">
                  <label>结束日期</label>
                  <input
                    type="date"
                    value={formatDateForInput(customEndDate)}
                    onChange={(e) => handleDateInputChange('end', e.target.value)}
                    min={formatDateForInput(customStartDate)}
                  />
                </div>
              </div>
              <div className="custom-date-actions">
                <button className="cancel-btn" onClick={handleCustomDateCancel}>
                  取消
                </button>
                <button 
                  className="confirm-btn" 
                  onClick={handleCustomDateConfirm}
                  disabled={!customStartDate || !customEndDate}
                >
                  确认
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
