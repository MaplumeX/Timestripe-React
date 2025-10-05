import { useState, useCallback } from 'react'
import { SortType, SortDirection } from '../utils/goalSorting'

interface UseSortStateProps {
  externalSortType?: SortType
  externalSortDirection?: SortDirection
  externalOnSortChange?: (sortType: SortType, direction: SortDirection) => void
  defaultSortType?: SortType
  defaultSortDirection?: SortDirection
}

interface UseSortStateReturn {
  currentSortType: SortType
  currentSortDirection: SortDirection
  handleSortChange: (sortType: SortType, direction: SortDirection) => void
}

/**
 * 排序状态管理Hook，统一处理内部和外部排序状态
 */
export function useSortState({
  externalSortType,
  externalSortDirection,
  externalOnSortChange,
  defaultSortType = 'createdAt',
  defaultSortDirection = 'asc'
}: UseSortStateProps = {}): UseSortStateReturn {
  // 内部排序状态
  const [internalSortType, setInternalSortType] = useState<SortType>(defaultSortType)
  const [internalSortDirection, setInternalSortDirection] = useState<SortDirection>(defaultSortDirection)
  
  // 使用外部排序状态或内部状态
  const currentSortType = externalSortType ?? internalSortType
  const currentSortDirection = externalSortDirection ?? internalSortDirection
  
  // 统一的排序变更处理函数
  const handleSortChange = useCallback((sortType: SortType, direction: SortDirection) => {
    if (externalOnSortChange) {
      externalOnSortChange(sortType, direction)
    } else {
      setInternalSortType(sortType)
      setInternalSortDirection(direction)
    }
  }, [externalOnSortChange])
  
  return {
    currentSortType,
    currentSortDirection,
    handleSortChange
  }
}